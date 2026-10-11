import type { TaskEvent } from '@/types/api';

export type WsStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface TaskStreamCallbacks {
  onEvent: (event: TaskEvent) => void;
  onStatusChange: (status: WsStatus) => void;
  onError: (error: string) => void;
}

export class TaskStreamClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 5;
  private readonly baseDelay = 1000;
  private taskId: string | null = null;
  private callbacks: TaskStreamCallbacks | null = null;
  private generation = 0;

  connect(taskId: string, callbacks: TaskStreamCallbacks): void {
    this.disconnect();
    this.taskId = taskId;
    this.callbacks = callbacks;
    this.reconnectAttempts = 0;
    this.doConnect();
  }

  disconnect(): void {
    this.generation++;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const oldSocket = this.ws;
    const oldCallbacks = this.callbacks;
    this.ws = null;
    this.taskId = null;
    this.callbacks = null;
    oldSocket?.close();
    oldCallbacks?.onStatusChange('disconnected');
  }

  private doConnect(): void {
    if (!this.taskId || !this.callbacks) return;

    const generation = this.generation;
    const callbacks = this.callbacks;
    const wsUrl = this.resolveWsUrl();
    const url = `${wsUrl}/api/tasks/${encodeURIComponent(this.taskId)}/stream`;

    callbacks.onStatusChange('connecting');
    const socket = new WebSocket(url);
    this.ws = socket;
    const active = () => this.generation === generation && this.ws === socket;

    socket.onopen = () => {
      if (!active()) return;
      this.reconnectAttempts = 0;
      callbacks.onStatusChange('connected');
    };

    socket.onmessage = (event) => {
      if (!active()) return;
      try {
        const data = JSON.parse(event.data) as TaskEvent;
        callbacks.onEvent(data);
      } catch {
        // ignore malformed messages
      }
    };

    socket.onerror = () => {
      if (active()) callbacks.onStatusChange('error');
    };

    socket.onclose = (event) => {
      if (!active()) return;
      this.ws = null;
      callbacks.onStatusChange('disconnected');

      // Don't reconnect if server closed normally (task finished/replayed)
      // or with app-level codes (4000+ = task not found, forbidden, etc.)
      if (event.code === 1000 || event.code >= 4000) return;

      this.scheduleReconnect(generation, callbacks);
    };
  }

  /**
   * Connect directly to Fastify. The browser sends the session cookie to the
   * same host even when the web and API ports differ.
   */
  private resolveWsUrl(): string {
    const win = globalThis as unknown as { location?: Location };
    if (process.env.NEXT_PUBLIC_API_WS_URL) return process.env.NEXT_PUBLIC_API_WS_URL;
    if (!win.location) return 'ws://localhost:4210';
    const { protocol, hostname } = win.location;
    const wsProt = protocol === 'https:' ? 'wss:' : 'ws:';
    return `${wsProt}//${hostname}:4210`;
  }

  private scheduleReconnect(generation: number, callbacks: TaskStreamCallbacks): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      callbacks.onError('Не удалось подключиться к серверу');
      return;
    }
    const delay = this.baseDelay * Math.pow(2, this.reconnectAttempts);
    this.reconnectAttempts++;
    this.reconnectTimer = setTimeout(() => {
      if (generation === this.generation) this.doConnect();
    }, delay);
  }
}

// Singleton instance for reuse across components
export const taskStream = new TaskStreamClient();
