import { afterEach, expect, it, vi } from 'vitest';
import { TaskStreamClient } from './ws-client';

class FakeSocket {
  static sockets: FakeSocket[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  constructor(readonly url: string) { FakeSocket.sockets.push(this); }
  close() { this.onclose?.({ code: 1000 }); }
}

afterEach(() => { vi.unstubAllGlobals(); FakeSocket.sockets = []; });

it('ignores callbacks from an old WebSocket after switching tasks', () => {
  vi.stubGlobal('WebSocket', FakeSocket);
  const client = new TaskStreamClient();
  const oldEvent = vi.fn();
  const newEvent = vi.fn();
  const newStatus = vi.fn();
  client.connect('A', { onEvent: oldEvent, onStatusChange: vi.fn(), onError: vi.fn() });
  const oldSocket = FakeSocket.sockets[0];
  client.connect('B', { onEvent: newEvent, onStatusChange: newStatus, onError: vi.fn() });
  oldSocket.onmessage?.({ data: JSON.stringify({ type: 'agent_message', data: { text: 'old' }, timestamp: 1 }) });
  oldSocket.onclose?.({ code: 1006 });
  expect(newEvent).not.toHaveBeenCalled();
  expect(newStatus).toHaveBeenCalledWith('connecting');
  expect(FakeSocket.sockets).toHaveLength(2);
  FakeSocket.sockets[1].onmessage?.({ data: JSON.stringify({ type: 'agent_message', data: { text: 'new' }, timestamp: 2 }) });
  expect(newEvent).toHaveBeenCalledTimes(1);
  client.disconnect();
});
