import puppeteer from 'puppeteer-extra';
import type { Browser, Page } from 'puppeteer';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { Lead } from '../../domain/entities/Lead';
import { SearchQuery } from '../../domain/entities/SearchQuery';
import { MapsSearchService } from '../../domain/services/MapsSearchService';
import { LeadStage } from '../../domain/value-objects/LeadStage';

puppeteer.use(StealthPlugin());

interface ScrapedPlace {
  name: string;
  address: string;
  rating?: number;
  reviewCount?: number;
  phone?: string;
  websiteUrl?: string;
  mapsUrl?: string;
  category?: string;
}

export class GoogleMapsScraper implements MapsSearchService {
  private browser: Browser | null = null;

  private async getBrowser(): Promise<Browser> {
    if (!this.browser || !this.browser.connected) {
      this.browser = await puppeteer.launch({
        headless: true as unknown as boolean,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-blink-features=AutomationControlled',
          '--disable-dev-shm-usage',
          '--window-size=1366,768',
        ],
      });
    }
    return this.browser;
  }

  async search(query: SearchQuery): Promise<Lead[]> {
    const textQuery = query.region
      ? `${query.type} en ${query.region}`
      : query.type;

    const maxResults = query.maxResults ?? 60;
    const browser = await this.getBrowser();
    const page = await browser.newPage();

    try {
      await page.setViewport({ width: 1366, height: 768 });

      const url = `https://www.google.com/maps/search/${encodeURIComponent(textQuery)}`;
      console.log(`[Scraper] Navegando a: ${url}`);

      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      await this.delay(2000, 4000);

      // Cerrar dialogo de cookies si aparece
      try {
        const cookieBtn = await page.$('[aria-label="Reject all"], [aria-label="Rechazar todo"]');
        if (cookieBtn) {
          await cookieBtn.click();
          await this.delay(1000, 2000);
        }
      } catch {
        // No hay dialogo de cookies
      }

      // Esperar que carguen los resultados (cards con role="article")
      await page.waitForSelector('div.Nv2PK', { timeout: 15000 });
      console.log('[Scraper] Resultados detectados');

      // Scroll para cargar mas resultados
      await this.scrollResults(page, maxResults);

      // Extraer datos de cada card
      const places = await this.extractCards(page);
      console.log(`[Scraper] Extraidos ${places.length} lugares del panel`);

      // Obtener detalles (telefono, website, reviews) haciendo click en cada uno
      const detailedPlaces = await this.extractDetails(page, places, maxResults);

      // Mapear a Lead
      return detailedPlaces.slice(0, maxResults).map((place, index) => ({
        id: -index,
        name: place.name,
        address: place.address,
        phone: place.phone,
        rating: place.rating,
        type: query.type,
        region: query.region,
        mapsUrl: place.mapsUrl ?? '',
        websiteUrl: place.websiteUrl,
        hasWebsite: !!place.websiteUrl,
        isWebsiteReachable: false,
        reviewCount: place.reviewCount,
        stage: LeadStage.COLD,
        photosCount: undefined,
        websiteResponseTimeMs: undefined,
        enrichedAt: undefined,
        tags: [],
        notes: [],
        socialLinks: undefined,
        email: undefined,
        createdAt: new Date(),
      }));
    } catch (error) {
      console.error('[Scraper] Error:', error);
      throw new Error(`Error scrapeando Google Maps: ${(error as Error).message}`);
    } finally {
      await page.close();
    }
  }

  private async scrollResults(page: Page, maxResults: number): Promise<void> {
    let previousCount = 0;
    let sameCountIterations = 0;
    const maxIterations = Math.ceil(maxResults / 10) + 5;

    for (let i = 0; i < maxIterations; i++) {
      // Scroll más agresivo para cargar más resultados por iteración
      await page.evaluate(() => {
        const feed = document.querySelector('div[role="feed"]');
        if (feed) {
          feed.scrollTop += 2000;
        }
      });

      // Delay más corto pero aleatorio para evitar detección
      await this.delay(800, 1500);

      const currentCount = await page.evaluate(() => {
        return document.querySelectorAll('div.Nv2PK').length;
      });

      console.log(`[Scraper] Scroll ${i + 1}: ${currentCount} resultados cargados`);

      if (currentCount >= maxResults) {
        console.log(`[Scraper] Alcanzados ${maxResults} resultados`);
        break;
      }

      if (currentCount === previousCount) {
        sameCountIterations++;
        // Detectar fin más rápido (3 iteraciones sin cambio)
        if (sameCountIterations >= 3) {
          console.log('[Scraper] No hay mas resultados para cargar');
          break;
        }
      } else {
        sameCountIterations = 0;
      }

      previousCount = currentCount;
    }
  }

  private async extractCards(page: Page): Promise<ScrapedPlace[]> {
    return page.evaluate(() => {
      const articles = document.querySelectorAll('div.Nv2PK');
      const places: ScrapedPlace[] = [];

      articles.forEach((article) => {
        // Nombre: div.qBF1Pd o aria-label del article
        const nameEl = article.querySelector('.qBF1Pd');
        const name = nameEl?.textContent?.trim()
          ?? article.getAttribute('aria-label')?.trim()
          ?? 'Sin nombre';

        // Rating: span.ZkP5Je tiene aria-label="X estrellas", valor en span.MW4etd
        const ratingEl = article.querySelector('span.ZkP5Je');
        const ratingLabel = ratingEl?.getAttribute('aria-label') ?? '';
        const ratingMatch = ratingLabel.match(/(\d+[.,]\d+)/);
        const rating = ratingMatch ? parseFloat(ratingMatch[1].replace(',', '.')) : undefined;

        // Link: a.hfpxzc
        const linkEl = article.querySelector('a.hfpxzc') as HTMLAnchorElement | null;
        const mapsUrl = linkEl?.href ?? '';

        // Direccion y categoria: estan en spans dentro de div.W4Efsd
        // Estructura del HTML:
        //   <span>Restaurante</span>
        //   <span> · </span>
        //   <span>Av. Corrientes 1269</span>
        //   (en otro W4Efsd: horario "Abierto · Cierra a la 1 a.m.")
        let address = '';
        let category = '';
        const infoDivs = article.querySelectorAll('.W4Efsd');
        for (const div of infoDivs) {
          if (address) break; // Ya encontramos la direccion

          const directSpans = div.querySelectorAll(':scope > div > span, :scope > span');
          const spanTexts = Array.from(directSpans).map(s => s.textContent?.trim() ?? '').filter(t => t.length > 0);

          // Buscar el span que tiene "·" como separador entre categoria y direccion
          for (const text of spanTexts) {
            if (text.includes('·')) {
              const parts = text.split('·').map(p => p.trim()).filter(p => p.length > 1);
              for (const part of parts) {
                // Ignorar horarios, accesibilidad y texto corto
                if (part.includes('Abierto') || part.includes('Cerrado') || part.includes('Cierra')
                    || part.includes('Abre') || part.includes('accesible') || part.length <= 2) {
                  continue;
                }
                if (!category && part.length < 40) {
                  category = part;
                } else if (!address) {
                  address = part;
                }
              }
            }
          }
        }

        // Si no encontramos direccion con "·", buscar spans con numeros (direcciones)
        if (!address) {
          const allSpansInArticle = article.querySelectorAll('.W4Efsd span');
          for (const span of allSpansInArticle) {
            const t = span.textContent?.trim() ?? '';
            // La direccion tiene un numero de calle y no es horario
            if (t.length > 5 && t.length < 60 && /\d/.test(t)
                && !t.includes('Abierto') && !t.includes('Cerrado') && !t.includes('Cierra')
                && !t.includes('Abre') && !t.includes('·') && !t.includes('estrella')
                && t !== category && !t.includes('Reservar') && !t.includes('Patrocinado')) {
              address = t;
              break;
            }
          }
        }

        places.push({ name, address, rating, mapsUrl, category });
      });

      // Eliminar duplicados por nombre
      const seen = new Set<string>();
      return places.filter((p) => {
        if (seen.has(p.name)) return false;
        seen.add(p.name);
        return true;
      });
    });
  }

  private async extractDetails(
    page: Page,
    places: ScrapedPlace[],
    maxResults: number
  ): Promise<ScrapedPlace[]> {
    const results: ScrapedPlace[] = [];
    const limit = Math.min(places.length, maxResults);

    for (let i = 0; i < limit; i++) {
      const place = places[i];
      console.log(`[Scraper] Detalle ${i + 1}/${limit}: ${place.name}`);

      try {
        // Volver a la lista (por si estamos en un detalle anterior)
        // Primero buscar la card por nombre y hacer click
        const clicked = await page.evaluate((placeName: string) => {
          const articles = document.querySelectorAll('div.Nv2PK');
          for (const article of articles) {
            const nameEl = article.querySelector('.qBF1Pd');
            const name = nameEl?.textContent?.trim() ?? article.getAttribute('aria-label')?.trim();
            if (name === placeName) {
              // Click en el link para abrir el detalle
              const link = article.querySelector('a.hfpxzc') as HTMLAnchorElement;
              if (link) {
                link.click();
                return true;
              }
            }
          }
          return false;
        }, place.name);

        if (!clicked) {
          console.log(`[Scraper] No se encontro card para: ${place.name}`);
          results.push(place);
          continue;
        }

        await this.delay(2500, 4500);

        // Extraer datos del panel de detalle
        const detailData = await page.evaluate(() => {
          let phone: string | undefined;
          let websiteUrl: string | undefined;
          let reviewCount: number | undefined;

          // Telefono: button con aria-label="Teléfono: XXX"
          const phoneBtn = document.querySelector('button[aria-label^="Teléfono:"]');
          if (phoneBtn) {
            const label = phoneBtn.getAttribute('aria-label') ?? '';
            const match = label.match(/Teléfono:\s*(.+)/);
            if (match) {
              phone = match[1].trim();
            }
          }

          // Fallback: link tel:
          if (!phone) {
            const phoneLink = document.querySelector('a[href^="tel:"]') as HTMLAnchorElement | null;
            if (phoneLink) {
              phone = phoneLink.href.replace('tel:', '');
            }
          }

          // Website: link con aria-label="Sitio web: XXX"
          const websiteLink = document.querySelector('a[aria-label^="Sitio web:" i], a[aria-label^="Website:" i]') as HTMLAnchorElement | null;
          if (websiteLink) {
            websiteUrl = websiteLink.href;
          }

          // Fallback: buscar link con data-tooltip="Abrir el sitio web"
          if (!websiteUrl) {
            const webTooltip = document.querySelector('a[data-tooltip*="sitio web" i], a[data-tooltip*="website" i]') as HTMLAnchorElement | null;
            if (webTooltip) {
              websiteUrl = webTooltip.href;
            }
          }

          // Reviews: buscar patron "X opiniones" en el texto
          const allText = document.body.innerText;
          const reviewMatch = allText.match(/(\d[\d.,]*)\s*(?:opiniones|reviews|reseñas|opinión|review)/i);
          if (reviewMatch) {
            reviewCount = parseInt(reviewMatch[1].replace(/[.,]/g, ''));
          }

          return { phone, websiteUrl, reviewCount };
        });

        results.push({
          ...place,
          phone: detailData.phone ?? place.phone,
          websiteUrl: detailData.websiteUrl ?? place.websiteUrl,
          reviewCount: detailData.reviewCount ?? place.reviewCount,
        });
      } catch (error) {
        console.log(`[Scraper] Error en ${place.name}: ${(error as Error).message}`);
        results.push(place);
      }

      // Volver a la lista haciendo click en el boton de back si existe
      try {
        const backBtn = await page.$('button[aria-label="Volver"], button[aria-label="Back"]');
        if (backBtn) {
          await backBtn.click();
          await this.delay(1000, 2000);
        }
      } catch {}

      if (i < limit - 1) {
        await this.delay(1500, 3000);
      }
    }

    return results;
  }

  private async delay(min: number, max: number): Promise<void> {
    const ms = Math.floor(Math.random() * (max - min + 1)) + min;
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
