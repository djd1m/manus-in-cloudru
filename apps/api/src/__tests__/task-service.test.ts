import { describe, it, expect, beforeEach } from 'vitest';
import { TaskService } from '../services/task-service.js';
import type { SandboxEvent } from '@manusru/shared';

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeSandboxEvent(type: SandboxEvent['type'] = 'agent_message'): SandboxEvent {
  return { type, data: { message: 'hello' }, timestamp: Date.now() };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('TaskService', () => {
  let service: TaskService;

  beforeEach(() => {
    service = new TaskService();
  });

  // ── create() ───────────────────────────────────────────────────────────────

  describe('create()', () => {
    it('returns a record with a valid UUID id', () => {
      const record = service.create('do something', null);
      expect(record.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it('sets status to pending', () => {
      const record = service.create('task text', null);
      expect(record.status).toBe('pending');
    });

    it('stores the provided text', () => {
      const text = 'analyse sales data';
      const record = service.create(text, null);
      expect(record.text).toBe(text);
    });

    it('stores the provided template', () => {
      const record = service.create('build a webapp', 'webapp');
      expect(record.template).toBe('webapp');
    });

    it('stores null template when none is given', () => {
      const record = service.create('some task', null);
      expect(record.template).toBeNull();
    });

    it('initialises artifacts and events as empty arrays', () => {
      const record = service.create('task', null);
      expect(record.artifacts).toEqual([]);
      expect(record.events).toEqual([]);
    });

    it('sets completedAt to null', () => {
      const record = service.create('task', null);
      expect(record.completedAt).toBeNull();
    });

    it('sets createdAt to a recent date', () => {
      const before = new Date();
      const record = service.create('task', null);
      const after = new Date();
      expect(record.createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(record.createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('generates unique ids for each call', () => {
      const a = service.create('first', null);
      const b = service.create('second', null);
      expect(a.id).not.toBe(b.id);
    });
  });

  // ── getById() ──────────────────────────────────────────────────────────────

  describe('getById()', () => {
    it('returns the record for a known id', () => {
      const record = service.create('task', null);
      expect(service.getById(record.id)).toBe(record);
    });

    it('returns undefined for an unknown id', () => {
      expect(service.getById('00000000-0000-0000-0000-000000000000')).toBeUndefined();
    });
  });

  // ── updateStatus() ────────────────────────────────────────────────────────

  describe('updateStatus()', () => {
    it('changes the status of an existing task', () => {
      const record = service.create('task', null);
      service.updateStatus(record.id, 'executing');
      expect(service.getById(record.id)?.status).toBe('executing');
    });

    it('silently ignores an unknown id', () => {
      expect(() =>
        service.updateStatus('00000000-0000-0000-0000-000000000000', 'executing'),
      ).not.toThrow();
    });
  });

  // ── addEvent() ────────────────────────────────────────────────────────────

  describe('addEvent()', () => {
    it('appends an event to the record', () => {
      const record = service.create('task', null);
      const event = makeSandboxEvent('tool_call');
      service.addEvent(record.id, event);
      expect(service.getById(record.id)?.events).toHaveLength(1);
      expect(service.getById(record.id)?.events[0]).toBe(event);
    });

    it('appends multiple events in order', () => {
      const record = service.create('task', null);
      const e1 = makeSandboxEvent('agent_message');
      const e2 = makeSandboxEvent('tool_result');
      service.addEvent(record.id, e1);
      service.addEvent(record.id, e2);
      const events = service.getById(record.id)?.events ?? [];
      expect(events).toHaveLength(2);
      expect(events[0]).toBe(e1);
      expect(events[1]).toBe(e2);
    });

    it('silently ignores an unknown id', () => {
      expect(() =>
        service.addEvent('00000000-0000-0000-0000-000000000000', makeSandboxEvent()),
      ).not.toThrow();
    });
  });

  // ── setArtifacts() ────────────────────────────────────────────────────────

  describe('setArtifacts()', () => {
    it('replaces the artifacts array on the record', () => {
      const record = service.create('task', null);
      const artifacts = [{ path: '/artifacts/report.pdf', size: 1024 }];
      service.setArtifacts(record.id, artifacts);
      expect(service.getById(record.id)?.artifacts).toEqual(artifacts);
    });

    it('overwrites previously set artifacts', () => {
      const record = service.create('task', null);
      service.setArtifacts(record.id, [{ path: '/old.txt', size: 10 }]);
      const next = [{ path: '/new.txt', size: 20 }];
      service.setArtifacts(record.id, next);
      expect(service.getById(record.id)?.artifacts).toEqual(next);
    });

    it('silently ignores an unknown id', () => {
      expect(() =>
        service.setArtifacts('00000000-0000-0000-0000-000000000000', []),
      ).not.toThrow();
    });
  });

  // ── complete() ────────────────────────────────────────────────────────────

  describe('complete()', () => {
    it('sets status to completed', () => {
      const record = service.create('task', null);
      service.complete(record.id);
      expect(service.getById(record.id)?.status).toBe('completed');
    });

    it('sets completedAt to a recent date', () => {
      const record = service.create('task', null);
      const before = new Date();
      service.complete(record.id);
      const after = new Date();
      const completedAt = service.getById(record.id)?.completedAt;
      expect(completedAt).not.toBeNull();
      expect(completedAt!.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(completedAt!.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('silently ignores an unknown id', () => {
      expect(() =>
        service.complete('00000000-0000-0000-0000-000000000000'),
      ).not.toThrow();
    });
  });

  // ── fail() ────────────────────────────────────────────────────────────────

  describe('fail()', () => {
    it('sets status to failed', () => {
      const record = service.create('task', null);
      service.fail(record.id);
      expect(service.getById(record.id)?.status).toBe('failed');
    });

    it('sets completedAt to a recent date', () => {
      const record = service.create('task', null);
      const before = new Date();
      service.fail(record.id);
      const after = new Date();
      const completedAt = service.getById(record.id)?.completedAt;
      expect(completedAt).not.toBeNull();
      expect(completedAt!.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(completedAt!.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('silently ignores an unknown id', () => {
      expect(() =>
        service.fail('00000000-0000-0000-0000-000000000000'),
      ).not.toThrow();
    });
  });

  // ── event buffer cap ─────────────────────────────────────────────────────

  describe('addEvent() buffer cap', () => {
    it('caps event buffer at 500', () => {
      const record = service.create('task', null);
      for (let i = 0; i < 600; i++) {
        service.addEvent(record.id, makeSandboxEvent());
      }
      expect(record.events).toHaveLength(500);
    });
  });

  // ── getEventBuffer() ─────────────────────────────────────────────────────

  describe('getEventBuffer()', () => {
    it('returns events for an existing task', () => {
      const record = service.create('task', null);
      const event = makeSandboxEvent();
      service.addEvent(record.id, event);
      expect(service.getEventBuffer(record.id)).toHaveLength(1);
      expect(service.getEventBuffer(record.id)[0]).toBe(event);
    });

    it('returns empty array for unknown id', () => {
      expect(service.getEventBuffer('00000000-0000-0000-0000-000000000000')).toEqual([]);
    });
  });

  // ── setSessionId() ──────────────────────────────────────────────────────

  describe('setSessionId()', () => {
    it('sets sessionId on existing task', () => {
      const record = service.create('task', null);
      service.setSessionId(record.id, 'session-123');
      expect(record.sessionId).toBe('session-123');
    });

    it('silently ignores unknown id', () => {
      expect(() =>
        service.setSessionId('00000000-0000-0000-0000-000000000000', 'session'),
      ).not.toThrow();
    });
  });

  // ── setError() ──────────────────────────────────────────────────────────

  describe('setError()', () => {
    it('sets error message on existing task', () => {
      const record = service.create('task', null);
      service.setError(record.id, 'Something failed');
      expect(record.error).toBe('Something failed');
    });

    it('silently ignores unknown id', () => {
      expect(() =>
        service.setError('00000000-0000-0000-0000-000000000000', 'err'),
      ).not.toThrow();
    });
  });

  // ── new fields on create ────────────────────────────────────────────────

  describe('new fields', () => {
    it('initialises sessionId as null', () => {
      const record = service.create('task', null);
      expect(record.sessionId).toBeNull();
    });

    it('initialises error as null', () => {
      const record = service.create('task', null);
      expect(record.error).toBeNull();
    });
  });

  // ── listByStatus() ────────────────────────────────────────────────────────

  describe('listByStatus()', () => {
    it('returns all tasks when no status filter is given', () => {
      service.create('a', null);
      service.create('b', null);
      expect(service.listByStatus()).toHaveLength(2);
    });

    it('returns only tasks matching the given status', () => {
      const t1 = service.create('first', null);
      service.create('second', null);
      service.complete(t1.id);

      const completed = service.listByStatus('completed');
      expect(completed).toHaveLength(1);
      expect(completed[0]?.id).toBe(t1.id);
    });

    it('returns an empty array when no tasks match the status', () => {
      service.create('task', null); // stays pending
      expect(service.listByStatus('executing')).toHaveLength(0);
    });

    it('correctly filters tasks after status transitions', () => {
      const t1 = service.create('task-1', null);
      const t2 = service.create('task-2', null);
      service.updateStatus(t1.id, 'executing');
      service.fail(t2.id);

      expect(service.listByStatus('pending')).toHaveLength(0);
      expect(service.listByStatus('executing')).toHaveLength(1);
      expect(service.listByStatus('failed')).toHaveLength(1);
    });
  });
});
