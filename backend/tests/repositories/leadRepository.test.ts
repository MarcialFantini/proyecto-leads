import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getDb } from '../../src/infrastructure/persistence/sqlite/db';
import { SqliteLeadRepository } from '../../src/infrastructure/persistence/sqlite/SqliteLeadRepository';
import { LeadStage } from '../../src/domain/value-objects/LeadStage';

describe('SqliteLeadRepository', () => {
  let repo: SqliteLeadRepository;

  beforeAll(async () => {
    // Initialize DB with migrations
    await getDb();
    repo = new SqliteLeadRepository();
  });

  describe('CRUD operations', () => {
    it('should save a lead with default tags and notes', async () => {
      const lead = await repo.save({
        name: 'Test Restaurant',
        address: 'Test Address 123',
        phone: '+1234567890',
        rating: 4.5,
        type: 'restaurant',
        region: 'Buenos Aires',
        mapsUrl: 'https://maps.google.com/test',
        websiteUrl: 'https://test.com',
        hasWebsite: true,
        isWebsiteReachable: true,
        reviewCount: 100,
        photosCount: 10,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      expect(lead.id).toBeGreaterThan(0);
      expect(lead.name).toBe('Test Restaurant');
      expect(lead.tags).toEqual([]);
      expect(lead.notes).toEqual([]);
    });

    it('should find lead by id', async () => {
      const saved = await repo.save({
        name: 'Find Test',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      const found = await repo.findById(saved.id);
      expect(found).toBeDefined();
      expect(found?.name).toBe('Find Test');
    });

    it('should update a lead', async () => {
      const saved = await repo.save({
        name: 'Update Test',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      const updated = await repo.update({
        ...saved,
        name: 'Updated Name',
        stage: LeadStage.VIEWED,
      });

      expect(updated.name).toBe('Updated Name');
      expect(updated.stage).toBe(LeadStage.VIEWED);
    });

    it('should delete a lead', async () => {
      const saved = await repo.save({
        name: 'Delete Test',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      const deleted = await repo.delete(saved.id);
      expect(deleted).toBe(true);

      const found = await repo.findById(saved.id);
      expect(found).toBeUndefined();
    });
  });

  describe('F1: Tags, Notes, Reminders', () => {
    it('should add a tag to lead', async () => {
      const saved = await repo.save({
        name: 'Tag Test',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      const withTag = await repo.addTag(saved.id, 'urgente');
      expect(withTag.tags).toContain('urgente');
    });

    it('should remove a tag from lead', async () => {
      const saved = await repo.save({
        name: 'Remove Tag Test',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: ['seguimiento'],
        notes: [],
      });

      const withoutTag = await repo.removeTag(saved.id, 'seguimiento');
      expect(withoutTag.tags).not.toContain('seguimiento');
    });

    it('should add a note to lead', async () => {
      const saved = await repo.save({
        name: 'Note Test',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      const withNote = await repo.addNote(saved.id, 'Llamar mañana');
      expect(withNote.notes.length).toBe(1);
      expect(withNote.notes[0].content).toBe('Llamar mañana');
    });

    it('should set a reminder', async () => {
      const saved = await repo.save({
        name: 'Reminder Test',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      const reminderDate = new Date('2025-12-25T10:00:00Z');
      const withReminder = await repo.setReminder(saved.id, reminderDate);
      expect(withReminder.reminderAt).toBeDefined();
    });
  });

  describe('F2: Advanced Filters', () => {
    it('should filter by stage', async () => {
      // Create leads with different stages
      await repo.save({
        name: 'Cold Lead',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      await repo.save({
        name: 'Warm Lead',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.INTERESTED,
        tags: [],
        notes: [],
      });

      const coldLeads = await repo.findAll({ stage: 'cold' });
      expect(coldLeads.every(l => l.stage === LeadStage.COLD)).toBe(true);
    });

    it('should filter by rating minimum', async () => {
      await repo.save({
        name: 'High Rated',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        rating: 4.5,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      await repo.save({
        name: 'Low Rated',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        rating: 3.0,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      const highRated = await repo.findAll({ ratingMin: 4 });
      expect(highRated.every(l => (l.rating ?? 0) >= 4)).toBe(true);
    });

    it('should filter by hasWebsite', async () => {
      await repo.save({
        name: 'With Website',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: true,
        isWebsiteReachable: true,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      await repo.save({
        name: 'Without Website',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      const withWeb = await repo.findAll({ hasWebsite: true });
      expect(withWeb.every(l => l.hasWebsite)).toBe(true);
    });
  });

  describe('F1: Update Stage', () => {
    it('should update stage directly', async () => {
      const saved = await repo.save({
        name: 'Stage Update Test',
        address: 'Address',
        type: 'shop',
        mapsUrl: 'http://maps.test',
        hasWebsite: false,
        isWebsiteReachable: false,
        stage: LeadStage.COLD,
        tags: [],
        notes: [],
      });

      const updated = await repo.updateStage(saved.id, 'won');
      expect(updated.stage).toBe(LeadStage.WON);
    });
  });
});