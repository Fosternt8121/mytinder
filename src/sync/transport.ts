import type { SyncMessage } from '../types';

/**
 * Транспорт синхронизации. Приложение не знает, как именно уезжают сообщения —
 * оно только шлёт и принимает SyncMessage. Реализаций две:
 *  - BroadcastChannelTransport — вкладки/устройства в одном браузере (демо, отладка);
 *  - ManualSignalTransport    — реальные два устройства через WebRTC DataChannel,
 *    где сигнализация (offer/answer/ICE) переносится вручную через QR-код или код.
 */
export interface Transport {
  readonly kind: 'local' | 'p2p';
  send(msg: SyncMessage): void;
  onMessage(handler: (msg: SyncMessage) => void): void;
  /** Событие смены статуса соединения: 'connecting' | 'online' | 'offline' */
  onStatus(handler: (status: ConnStatus) => void): void;
  close(): void;
}

export type ConnStatus = 'connecting' | 'online' | 'offline';

/** Транспорт поверх BroadcastChannel: работает между вкладками одного браузера. */
export function createLocalTransport(channelName: string): Transport {
  const ch = new BroadcastChannel(channelName);
  const handlers = new Set<(m: SyncMessage) => void>();
  const statusHandlers = new Set<(s: ConnStatus) => void>();

  ch.onmessage = (e) => {
    for (const h of handlers) h(e.data as SyncMessage);
  };

  // BroadcastChannel всегда «онлайн» — считаем connected сразу
  statusHandlers.forEach((h) => h('online'));

  return {
    kind: 'local',
    send: (msg) => ch.postMessage(msg),
    onMessage: (h) => handlers.add(h),
    onStatus: (h) => {
      statusHandlers.add(h);
      h('online');
    },
    close: () => ch.close(),
  };
}

/**
 * Объединяет несколько транспортов в один: сообщения уходят во все,
 * принимаются от любого. Статус пары берётся у «главного» транспорта
 * (обычно P2P-автопоиска) — чтобы индикатор честно показывал поиск партнёра,
 * а не локальные вкладки.
 */
export function createMultiTransport(transports: Transport[], statusFrom?: Transport): Transport {
  const msgHandlers = new Set<(m: SyncMessage) => void>();
  const statusHandlers = new Set<(s: ConnStatus) => void>();
  let status: ConnStatus = 'offline';

  for (const t of transports) {
    t.onMessage((m) => {
      for (const h of msgHandlers) h(m);
    });
  }

  const source = statusFrom ?? transports[0];
  source?.onStatus((s) => {
    status = s;
    for (const h of statusHandlers) h(s);
  });

  return {
    kind: 'p2p',
    send: (msg) => {
      for (const t of transports) t.send(msg);
    },
    onMessage: (h) => {
      msgHandlers.add(h);
    },
    onStatus: (h) => {
      statusHandlers.add(h);
      h(status);
    },
    close: () => {
      for (const t of transports) t.close();
    },
  };
}