import type { Transport, ConnStatus } from './transport';
import type { SyncMessage } from '../types';

/**
 * P2P-транспорт на WebRTC DataChannel — синхронизация двух телефонов БЕЗ сервера.
 *
 * Схема «copy-paste signaling» (non-trickle ICE):
 *  1. Хост: createOffer() -> ждём сбора ICE-кандидатов -> получаем ОДИН код (offer).
 *  2. Гость: вставляет код хоста в acceptOffer() -> получает ОДИН код (answer).
 *  3. Хост: вставляет код гостя в acceptSignal() -> соединение установлено.
 *  Дальше данные идут напрямую между устройствами (P2P), сервер не участвует.
 *
 * Код — это base64url(JSON(SDP)). Его можно передать текстом или отрисовать QR-кодом.
 */

export type SignalRole = 'host' | 'guest';

export interface P2PEvents {
  onStatus?: (s: ConnStatus) => void;
  onMessage?: (msg: SyncMessage) => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ],
};

/**
 * Сжатие сигнала: JSON -> gzip -> base64url.
 * Код укладывается в ~1/3 от исходного размера и влезает в один QR-код.
 * Если CompressionStream недоступен — фолбэк на чистый base64.
 */
const GZIP_MAGIC = '1';

export async function encodeSignal(obj: unknown): Promise<string> {
  const json = JSON.stringify(obj);
  if (typeof CompressionStream !== 'undefined') {
    const bytes = new TextEncoder().encode(json);
    const cs = new CompressionStream('gzip');
    const writer = cs.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const buf = await new Response(cs.readable).arrayBuffer();
    const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    return GZIP_MAGIC + b64;
  }
  return btoa(unescape(encodeURIComponent(json)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function decodeSignal<T>(code: string): Promise<T> {
  const clean = code.trim().replace(/\s+/g, '');
  const b64 = clean.replace(/-/g, '+').replace(/_/g, '/');
  if (clean.startsWith(GZIP_MAGIC) && typeof DecompressionStream !== 'undefined') {
    const bin = atob(b64.slice(1));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const text = await new Response(ds.readable).text();
    return JSON.parse(text) as T;
  }
  return JSON.parse(decodeURIComponent(escape(atob(b64)))) as T;
}

/** Ждём завершения сбора ICE-кандидатов (или таймаут), чтобы SDP был самодостаточным. */
function waitForIce(pc: RTCPeerConnection, timeoutMs = 3500): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      pc.removeEventListener('icegatheringstatechange', onChange);
      resolve();
    };
    const onChange = () => {
      if (pc.iceGatheringState === 'complete') finish();
    };
    pc.addEventListener('icegatheringstatechange', onChange);
    window.setTimeout(finish, timeoutMs);
  });
}

export class P2PTransport implements Transport {
  readonly kind = 'p2p' as const;
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private events: P2PEvents;
  private queue: string[] = [];
  private open = false;
  private messageHandlers = new Set<(msg: SyncMessage) => void>();
  private statusHandlers = new Set<(s: ConnStatus) => void>();

  constructor(_role: SignalRole, events: P2PEvents = {}) {
    this.events = events;
  }

  send(msg: SyncMessage) {
    const payload = JSON.stringify({ t: 'msg', d: msg });
    if (this.dc && this.dc.readyState === 'open') {
      this.dc.send(payload);
    } else {
      // Соединение ещё не открыто — придержим сообщения до onopen
      this.queue.push(payload);
    }
  }

  onMessage(handler: (msg: SyncMessage) => void) {
    this.messageHandlers.add(handler);
  }

  onStatus(handler: (s: ConnStatus) => void) {
    this.statusHandlers.add(handler);
  }

  private setStatus(s: ConnStatus) {
    this.events.onStatus?.(s);
    for (const h of this.statusHandlers) h(s);
  }

  private flushQueue() {
    if (!this.dc || this.dc.readyState !== 'open') return;
    for (const p of this.queue) this.dc.send(p);
    this.queue = [];
  }

  private setupChannel(dc: RTCDataChannel) {
    this.dc = dc;
    dc.onopen = () => {
      this.open = true;
      this.setStatus('online');
      this.flushQueue();
    };
    dc.onclose = () => {
      this.open = false;
      this.setStatus('offline');
    };
    dc.onmessage = (e) => {
      try {
        const parsed = JSON.parse(e.data);
        if (parsed.t === 'msg') {
          this.events.onMessage?.(parsed.d as SyncMessage);
          for (const h of this.messageHandlers) h(parsed.d as SyncMessage);
        }
      } catch {
        /* игнорируем не-JSON */
      }
    };
  }

  private wireConnection(pc: RTCPeerConnection) {
    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') {
        if (!this.open) this.setStatus('connecting');
      } else if (st === 'disconnected' || st === 'failed' || st === 'closed') {
        if (!this.open) this.setStatus('offline');
      }
    };
    pc.ondatachannel = (e) => this.setupChannel(e.channel);
  }

  /** Хост: создаёт offer и возвращает ОДИН код для передачи гостю. */
  async createOffer(): Promise<string> {
    this.pc = new RTCPeerConnection(RTC_CONFIG);
    this.wireConnection(this.pc);
    this.setStatus('connecting');
    const dc = this.pc.createDataChannel('pairpick', { ordered: true });
    this.setupChannel(dc);
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    await waitForIce(this.pc);
    return await encodeSignal({ sdp: this.pc.localDescription?.toJSON() });
  }

  /** Гость: принимает offer хоста, возвращает ОДИН код (answer) для передачи хосту. */
  async acceptOffer(offerCode: string): Promise<string> {
    this.pc = new RTCPeerConnection(RTC_CONFIG);
    this.wireConnection(this.pc);
    this.setStatus('connecting');
    const { sdp } = await decodeSignal<{ sdp: RTCSessionDescriptionInit }>(offerCode);
    await this.pc.setRemoteDescription(new RTCSessionDescription(sdp));
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    await waitForIce(this.pc);
    return await encodeSignal({ sdp: this.pc.localDescription?.toJSON() });
  }

  /** Хост: принимает answer гостя и завершает соединение. */
  async acceptSignal(code: string): Promise<void> {
    if (!this.pc) throw new Error('Сначала создайте пару');
    const { sdp } = await decodeSignal<{ sdp: RTCSessionDescriptionInit }>(code);
    if (!sdp || sdp.type !== 'answer') throw new Error('Это не код ответа');
    await this.pc.setRemoteDescription(new RTCSessionDescription(sdp));
  }

  close() {
    this.dc?.close();
    this.pc?.close();
    this.dc = null;
    this.pc = null;
    this.open = false;
  }
}