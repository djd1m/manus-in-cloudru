import { describe, it, expect, vi } from 'vitest';
import { wsStreamRoutes } from '../routes/ws-stream.js';
import { buildTaskRecord } from './test-helpers.js';

const id = '11111111-2222-4333-8444-555555555555';

describe('WebSocket task replay', () => {
  it('re-reads after subscribing so a completion during ownership lookup is replayed', async () => {
    let handler!: (socket: any, req: any) => Promise<void>;
    const app = {
      get: (_path: string, _options: unknown, fn: typeof handler) => { handler = fn; },
      log: { info: vi.fn(), warn: vi.fn(), debug: vi.fn() },
    };
    const terminal = { type: 'task_complete', data: { result: 'durable' }, timestamp: Date.now() };
    const executing = buildTaskRecord({ id, userId: 'owner', status: 'executing' });
    const completed = buildTaskRecord({ id, userId: 'owner', status: 'completed', events: [terminal as never] });
    const repo = { getById: vi.fn().mockResolvedValueOnce(executing).mockResolvedValueOnce(completed) };
    const wsManager = { subscribe: vi.fn(), unsubscribe: vi.fn(), getSubscriberCount: vi.fn(() => 0) };
    await wsStreamRoutes(app as never, { taskRepository: repo as never, wsManager: wsManager as never, allowedOrigins: ['http://localhost:3210'] });
    const socket = { OPEN: 1, readyState: 1, send: vi.fn(), close: vi.fn(), on: vi.fn() };
    const req = { params: { id }, headers: { origin: 'http://localhost:3210' }, user: { id: 'owner' }, ip: '127.0.0.1' };
    await handler(socket, req);
    expect(wsManager.subscribe).toHaveBeenCalledWith(id, socket);
    expect(socket.send).toHaveBeenCalledWith(JSON.stringify(terminal));
    expect(wsManager.unsubscribe).toHaveBeenCalledWith(id, socket);
    expect(socket.close).toHaveBeenCalledWith(1000, 'Task already finished');
  });

  it('does not send stale executing state to a socket closed during the second read', async () => {
    let handler!: (socket: any, req: any) => Promise<void>;
    const app = { get: (_path: string, _opts: unknown, fn: typeof handler) => { handler = fn; }, log: { info: vi.fn(), warn: vi.fn(), debug: vi.fn() } };
    const socket = { OPEN: 1, readyState: 1, send: vi.fn(), close: vi.fn(), on: vi.fn() };
    const snapshot = buildTaskRecord({ id, userId: 'owner', status: 'executing' });
    const repo = { getById: vi.fn().mockResolvedValueOnce(snapshot).mockImplementationOnce(async () => {
      socket.readyState = 3;
      const closeListener = socket.on.mock.calls.find(([name]) => name === 'close')?.[1];
      closeListener?.(1000);
      return snapshot;
    }) };
    const wsManager = { subscribe: vi.fn(), unsubscribe: vi.fn(), getSubscriberCount: vi.fn(() => 0) };
    await wsStreamRoutes(app as never, { taskRepository: repo as never, wsManager: wsManager as never, allowedOrigins: ['http://localhost:3210'] });
    await handler(socket, { params: { id }, headers: { origin: 'http://localhost:3210' }, user: { id: 'owner' }, ip: '127.0.0.1' });
    expect(socket.send).not.toHaveBeenCalled();
    expect(wsManager.unsubscribe).toHaveBeenCalledWith(id, socket);
  });
});
