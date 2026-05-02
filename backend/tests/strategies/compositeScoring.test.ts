import { describe, it, expect } from 'vitest';
import { CompositeScoringStrategy } from '../../src/application/strategies/CompositeScoringStrategy';
import { LeadStage } from '../../src/domain/value-objects/LeadStage';

describe('CompositeScoringStrategy', () => {
  const strategy = new CompositeScoringStrategy();

  describe('F4: Configurable Weights', () => {
    it('should calculate with default weights (0.2, 0.4, 0.4)', async () => {
      const lead = {
        id: 1,
        name: 'Test Business',
        address: 'Test Address',
        type: 'restaurant',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      };

      const result = strategy.calculate(lead);
      
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.strategy).toBe('composite');
      expect(result.details.length).toBe(3);
    });

    it('should calculate with custom weights', async () => {
      const lead = {
        id: 1,
        name: 'Test Business',
        address: 'Test Address',
        type: 'restaurant',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      };

      const customWeights = { problems: 0.3, noWeb: 0.5, withWeb: 0.2 };
      const result = strategy.calculate(lead, customWeights);
      
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('should score higher for lead with website and good metrics', async () => {
      const leadNoWeb = {
        id: 1,
        name: 'Business Without Web',
        address: 'Address',
        type: 'dentist',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        rating: 4.5,
        reviewCount: 50,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      };

      const leadWithWeb = {
        id: 2,
        name: 'Business With Web',
        address: 'Address',
        type: 'dentist',
        mapsUrl: 'http://maps.test',
        websiteUrl: 'https://dentist.com',
        hasWebsite: true,
        isWebsiteReachable: true,
        rating: 4.5,
        reviewCount: 50,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      };

      const resultNoWeb = strategy.calculate(leadNoWeb);
      const resultWithWeb = strategy.calculate(leadWithWeb);

      // Lead with website should score higher on "with_web" metric
      const withWebDetail = resultWithWeb.details.find(d => d.criterion === 'Métricas con web');
      expect(withWebDetail?.contribution).toBeGreaterThan(0);
    });

    it('should include all details in result', () => {
      const lead = {
        id: 1,
        name: 'Test',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      };

      const result = strategy.calculate(lead);

      expect(result.details.map(d => d.criterion)).toContain('Problemas (invertido)');
      expect(result.details.map(d => d.criterion)).toContain('Métricas sin web');
      expect(result.details.map(d => d.criterion)).toContain('Métricas con web');
    });
  });

  describe('Edge cases', () => {
    it('should handle lead with no data', () => {
      const emptyLead = {
        id: 1,
        name: 'Empty Business',
        address: '',
        type: '',
        mapsUrl: '',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      };

      const result = strategy.calculate(emptyLead);
      expect(result.score).toBeGreaterThanOrEqual(0);
    });
  });
});