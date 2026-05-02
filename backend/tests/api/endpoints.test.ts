import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import request from 'supertest';

// Set env before importing server
process.env.MAPS_MODE = 'scraper';
process.env.GOOGLE_MAPS_API_KEY = 'test-key-for-tests';

import { createServer } from '../../src/infrastructure/web/server';
import { getDb } from '../../src/infrastructure/persistence/sqlite/db';

describe('API Endpoints', () => {
  let app: express.Application;

  beforeAll(async () => {
    app = createServer();
  });

  // Helper to create a test lead directly in DB
  async function createTestLead(name = 'Test Lead') {
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO leads (name, address, phone, rating, type, region, maps_url, website_url, has_website, is_website_reachable, review_count, photos_count, website_response_time_ms, enriched_at, stage, tags, notes, reminder_at, social_links, email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      name, 'Test Address 123', '123456789', 4.5, 'test', 'test-region', 'https://maps.google.com/test', 'https://example.com', 1, 1, 10, 5, 200, new Date().toISOString(), 'cold', '[]', '[]', null, '{}', null
    );
    return result.lastID;
  }

  describe('GET /api/leads', () => {
    it('should return leads list', async () => {
      const res = await request(app).get('/api/leads');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should filter by stage', async () => {
      const res = await request(app).get('/api/leads?stage=cold');
      expect(res.status).toBe(200);
    });

    it('should filter by ratingMin', async () => {
      const res = await request(app).get('/api/leads?ratingMin=4');
      expect(res.status).toBe(200);
    });
  });

  describe('GET /api/dashboard/metrics', () => {
    it('should return dashboard metrics', async () => {
      const res = await request(app).get('/api/dashboard/metrics');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('total');
      expect(res.body).toHaveProperty('byStage');
      expect(res.body).toHaveProperty('byType');
    });
  });

  describe('PUT /api/leads/:id/stage', () => {
    it('should update lead stage', async () => {
      const leadId = await createTestLead('Stage Test Lead');
      const updateRes = await request(app)
        .put(`/api/leads/${leadId}/stage`)
        .send({ stage: 'won' });
      
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.stage).toBe('won');
    });
  });

  describe('POST /api/leads/:id/tags', () => {
    it('should add tag to lead', async () => {
      const leadId = await createTestLead('Tag Test Lead');
      const tagRes = await request(app)
        .post(`/api/leads/${leadId}/tags`)
        .send({ tag: 'test-tag' });
      
      expect(tagRes.status).toBe(200);
      expect(tagRes.body.tags).toContain('test-tag');
    });
  });

  describe('POST /api/leads/:id/notes', () => {
    it('should add note to lead', async () => {
      const leadId = await createTestLead('Note Test Lead');
      const noteRes = await request(app)
        .post(`/api/leads/${leadId}/notes`)
        .send({ note: 'Test note content' });
      
      expect(noteRes.status).toBe(200);
      expect(noteRes.body.notes.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/jobs', () => {
    it('should return empty jobs list', async () => {
      const res = await request(app).get('/api/jobs');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe('POST /api/jobs', () => {
    it('should create a score job', async () => {
      const res = await request(app)
        .post('/api/jobs')
        .send({ type: 'score' });
      
      expect(res.status).toBe(201);
      expect(res.body.type).toBe('score');
      expect(res.body.status).toBe('pending');
    });
  });

  describe('GET /api/automation/config', () => {
    it('should return automation config', async () => {
      const res = await request(app).get('/api/automation/config');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('enrichEnabled');
      expect(res.body).toHaveProperty('scoreEnabled');
      expect(res.body).toHaveProperty('screenshotEnabled');
    });
  });

  describe('GET /api/automation/status', () => {
    it('should return automation status', async () => {
      const res = await request(app).get('/api/automation/status');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('activeJobs');
    });
  });
});