import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WsManager } from '../services/ws-manager.js';
import type { SandboxEvent } from '@manusru/shared';

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Creates a mock logger that satisfies the Logger interface used by WsManager.
 */
function makeLogger() {
  return {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  };
}

/**
 * Creates a mock WebSocket in OPEN state.
 * readyState === 1 mirrors WebSocket.OPEN.
 * OPEN is also set as an instance property because the implementation reads
 * `ws.OPEN` (not a global constant) for portability with the `ws` library.
 */
function makeOpenSocket() {
  return {
    OPEN: 1 as const,
    readyState: 1 as number,
    send: vi.fn(),
    close: vi.fn(),
  };
}

/**
 * Creates a mock WebSocket in CLOSED state (readyState 3).
 */
function makeClosedSocket() {
  return {
    OPEN: 1 as const,
    readyState: 3 as number,
    send: vi.fn(),
    close: vi.fn(),
  };
}

function makeSandboxEvent(): SandboxEvent {
  return { type: 'agent_message', data: { content: 'hello' }, timestamp: Date.now() };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('WsManager', () => {
  let logger: ReturnType<typeof makeLogger>;
  let manager: WsManager;

  beforeEach(() => {
    logger = makeLogger();
    // Cast is safe: we only call the methods defined on makeLogger().
    manager = new WsManager(logger as never);
  });

  // ── subscribe() ───────────────────────────────────────────────────────────

  describe('subscribe()', () => {
    it('registers a connection for a task', () => {
      const ws = makeOpenSocket();
      manager.subscribe('task-1', ws as never);
      expect(manager.getSubscriberCount('task-1')).toBe(1);
    });

    it('allows multiple connections for the same task', () => {
      const ws1 = makeOpenSocket();
      const ws2 = makeOpenSocket();
      manager.subscribe('task-1', ws1 as never);
      manager.subscribe('task-1', ws2 as never);
      expect(manager.getSubscriberCount('task-1')).toBe(2);
    });

    it('keeps subscriptions for different tasks independent', () => {
      manager.subscribe('task-A', makeOpenSocket() as never);
      manager.subscribe('task-B', makeOpenSocket() as never);
      expect(manager.getSubscriberCount('task-A')).toBe(1);
      expect(manager.getSubscriberCount('task-B')).toBe(1);
    });
  });

  // ── broadcast() ───────────────────────────────────────────────────────────

  describe('broadcast()', () => {
    it('sends the serialised event to all open subscribers', () => {
      const ws1 = makeOpenSocket();
      const ws2 = makeOpenSocket();
      manager.subscribe('task-1', ws1 as never);
      manager.subscribe('task-1', ws2 as never);

      const event = makeSandboxEvent();
      manager.broadcast('task-1', event);

      expect(ws1.send).toHaveBeenCalledTimes(1);
      expect(ws2.send).toHaveBeenCalledTimes(1);

      // The payload must be valid JSON containing the event data.
      const parsed = JSON.parse(ws1.send.mock.calls[0][0] as string) as unknown;
      expect(parsed).toMatchObject({ type: event.type });
    });

    it('does nothing when there are no subscribers', () => {
      // Must not throw.
      expect(() => manager.broadcast('unknown-task', makeSandboxEvent())).not.toThrow();
    });

    it('skips connections whose readyState is not OPEN', () => {
      const openWs = makeOpenSocket();
      const closedWs = makeClosedSocket();
      manager.subscribe('task-1', openWs as never);
      manager.subscribe('task-1', closedWs as never);

      manager.broadcast('task-1', makeSandboxEvent());

      expect(openWs.send).toHaveBeenCalledTimes(1);
      expect(closedWs.send).not.toHaveBeenCalled();
    });

    it('prunes closed connections so they no longer count as subscribers', () => {
      const openWs = makeOpenSocket();
      const closedWs = makeClosedSocket();
      manager.subscribe('task-1', openWs as never);
      manager.subscribe('task-1', closedWs as never);

      // Before broadcast both are subscribed.
      expect(manager.getSubscriberCount('task-1')).toBe(2);

      manager.broadcast('task-1', makeSandboxEvent());

      // After broadcast the closed one must have been pruned.
      expect(manager.getSubscriberCount('task-1')).toBe(1);
    });
  });

  // ── unsubscribe() ─────────────────────────────────────────────────────────

  describe('unsubscribe()', () => {
    it('removes the specific connection from the subscriber set', () => {
      const ws = makeOpenSocket();
      manager.subscribe('task-1', ws as never);
      manager.unsubscribe('task-1', ws as never);
      expect(manager.getSubscriberCount('task-1')).toBe(0);
    });

    it('only removes the specified connection, leaving others intact', () => {
      const ws1 = makeOpenSocket();
      const ws2 = makeOpenSocket();
      manager.subscribe('task-1', ws1 as never);
      manager.subscribe('task-1', ws2 as never);
      manager.unsubscribe('task-1', ws1 as never);
      expect(manager.getSubscriberCount('task-1')).toBe(1);
    });

    it('silently ignores an unknown task id', () => {
      expect(() =>
        manager.unsubscribe('no-such-task', makeOpenSocket() as never),
      ).not.toThrow();
    });
  });

  // ── cleanup() ─────────────────────────────────────────────────────────────

  describe('cleanup()', () => {
    it('calls close() on every subscriber', () => {
      const ws1 = makeOpenSocket();
      const ws2 = makeOpenSocket();
      manager.subscribe('task-1', ws1 as never);
      manager.subscribe('task-1', ws2 as never);

      manager.cleanup('task-1');

      expect(ws1.close).toHaveBeenCalledTimes(1);
      expect(ws2.close).toHaveBeenCalledTimes(1);
    });

    it('removes all connections so subscriber count drops to zero', () => {
      const ws = makeOpenSocket();
      manager.subscribe('task-1', ws as never);
      manager.cleanup('task-1');
      expect(manager.getSubscriberCount('task-1')).toBe(0);
    });

    it('silently ignores an unknown task id', () => {
      expect(() => manager.cleanup('no-such-task')).not.toThrow();
    });
  });

  // ── getSubscriberCount() ──────────────────────────────────────────────────

  describe('getSubscriberCount()', () => {
    it('returns 0 for a task with no subscribers', () => {
      expect(manager.getSubscriberCount('task-x')).toBe(0);
    });

    it('returns the correct count as subscriptions change', () => {
      const ws1 = makeOpenSocket();
      const ws2 = makeOpenSocket();

      manager.subscribe('task-1', ws1 as never);
      expect(manager.getSubscriberCount('task-1')).toBe(1);

      manager.subscribe('task-1', ws2 as never);
      expect(manager.getSubscriberCount('task-1')).toBe(2);

      manager.unsubscribe('task-1', ws1 as never);
      expect(manager.getSubscriberCount('task-1')).toBe(1);
    });
  });
});
