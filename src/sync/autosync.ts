import { joinRoom } from 'trystero';
import { joinRoom as joinTorrentRoom } from '@trystero-p2p/torrent';
import type { Room, MessageAction } from 'trystero';
import type { SyncMessage } from '../types';
import type { Transport, ConnStatus } from './transport';

/**
 * Автосинхронизация БЕЗ кодов и паролей.
 *
 * Оба устройства просто открывают приложение и сами находят друг друга:
 * trystero знакомит браузеры через публичные ретрансляторы (Nostr + BitTorrent),
 * после чего данные идут напрямую по WebRTC (P2P), end-to-end encrypted.
 *
 * «Семейный ключ» зашит в код и шифрует discovery — посторонние не увидят
 * комнату, а пользователю ничего вводить не нужно. Комната ограничена двумя
 * участниками (maxUsers), поэтому пара «он + она» занимает её целиком.
 */

// Уникальный канал приложения и комната пары.
const APP_ID = 'pairpick.naptopicka.app';
const ROOM_ID = 'forever';
// Зашитый семейный ключ: шифрует сигнализацию, отсекая посторонних.
const FAMILY_KEY = 'naptopicka-forever-7f3k9x2q';
const MAX_USERS = 2;

export interface AutoSyncEvents {
  onStatus?: (s: ConnStatus) => void;
  onMessage?: (msg: SyncMessage) => void;
/** Срабатывает один раз при первом появлении партнёра — для эффекта «вы нашлись». */
  onPartnerFound?: () => void;
}

interface Channel {
  room: Room;
  action: MessageAction<SyncMessage>;
  active: boolean;
}

export class AutoSyncTransport implements Transport {
  readonly kind = 'p2p' as const;
  private channels: Channel[] = [];
  private statusHandlers = new Set<(s: ConnStatus) => void>();
  private messageHandlers = new Set<(m: SyncMessage) => void>();
  private events: AutoSyncEvents;
  private found = false;
  private closed = false;
  private status: ConnStatus = 'offline';

  constructor(events: AutoSyncEvents = {}) {
    this.events = events;
    this.start();
  }

  /** Запускаем две стратегии signaling в гонке: кто первый найдёт партнёра — тот и активный. */
  private start() {
    const strategies: { join: typeof joinRoom }[] = [
      { join: joinRoom },
      { join: joinTorrentRoom },
    ];
    for (const s of strategies) {
      try {
        const room = s.join(
          {
            appId: APP_ID,
            password: FAMILY_KEY,
            maxUsers: MAX_USERS,
            relayConfig: { redundancy: 5 },
          },
          ROOM_ID,
        );
        const action = room.makeAction<SyncMessage>('sync');
        const channel: Channel = { room, action, active: true };
        action.onMessage((data) => {
          if (!channel.active || this.closed) return;
          this.deliver(data as SyncMessage);
        });
        room.onPeerJoin(() => this.handlePeerJoin(channel));
        room.onPeerLeave(() => this.handlePeerLeave(channel));
        this.channels.push(channel);
      } catch {
        /* стратегия недоступна — работаем на остальных */
      }
    }
    this.setStatus('connecting');
  }

  private handlePeerJoin(channel: Channel) {
    if (this.closed || !channel.active) return;
    // Первый нашедший канал становится активным, остальные закрываем (без дублей)
    for (const c of this.channels) {
      if (c !== channel) {
        c.active = false;
        c.room.leave().catch(() => {});
      }
    }
    this.setStatus('online');
    if (!this.found) {
      this.found = true;
      this.events.onPartnerFound?.();
    }
  }

  private handlePeerLeave(channel: Channel) {
    if (this.closed || !channel.active) return;
    if (Object.keys(channel.room.getPeers()).length === 0) {
      this.found = false;
      this.setStatus('offline');
    }
  }

  private deliver(msg: SyncMessage) {
    this.events.onMessage?.(msg);
    for (const h of this.messageHandlers) h(msg);
  }

  send(msg: SyncMessage) {
    const active = this.channels.find((c) => c.active);
    active?.action.send(msg).catch(() => {});
  }

  onMessage(handler: (msg: SyncMessage) => void) {
    this.messageHandlers.add(handler);
  }

  onStatus(handler: (s: ConnStatus) => void) {
    this.statusHandlers.add(handler);
    handler(this.status);
  }

  private setStatus(s: ConnStatus) {
    this.status = s;
    this.events.onStatus?.(s);
    for (const h of this.statusHandlers) h(s);
  }

  close() {
    this.closed = true;
    for (const c of this.channels) {
      c.active = false;
      c.room.leave().catch(() => {});
    }
    this.channels = [];
  }
}