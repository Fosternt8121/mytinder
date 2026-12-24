import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Wifi,
  WifiOff,
  QrCode,
  Copy,
  Check,
  Smartphone,
  X,
  RefreshCw,
  Link2,
} from 'lucide-react';
import QRCode from 'qrcode';
import { P2PTransport } from '../sync/p2p';
import { useApp } from '../store/useApp';

type Phase = 'idle' | 'hosting' | 'joining' | 'connected';

export function SyncPanel({ onClose }: { onClose: () => void }) {
  const connStatus = useApp((s) => s.connStatus);
  const connect = useApp((s) => s.connect);
  const disconnect = useApp((s) => s.disconnect);
  const me = useApp((s) => s.me);
  const setName = useApp((s) => s.setName);

  const [phase, setPhase] = useState<Phase>('idle');
  const [localCode, setLocalCode] = useState('');
  const [remoteCode, setRemoteCode] = useState('');
  const [answerCode, setAnswerCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [nameDraft, setNameDraft] = useState(me.name);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const p2p = useRef<P2PTransport | null>(null);

  const online = connStatus === 'online';

  // Размонтирование панели НЕ рвёт живое соединение: транспорт хранится в сторе
  // и переживает закрытие панели. Чистим только незавершённое/битое подключение.
  useEffect(
    () => () => {
      const st = useApp.getState();
      if (st.connStatus !== 'online' && p2p.current) {
        p2p.current.close();
      }
    },
    [],
  );

  const attach = (t: P2PTransport) => {
    p2p.current = t;
    connect('p2p', t);
  };

  const makeQr = async (code: string) => {
    try {
      const url = await QRCode.toDataURL(code, { width: 280, margin: 1, color: { dark: '#1a0f2f', light: '#ffffff' } });
      setQrDataUrl(url);
    } catch {
      setQrDataUrl('');
    }
  };

  const startHosting = async () => {
    setError('');
    setBusy(true);
    try {
      const t = new P2PTransport('host', {
        onStatus: (s) => {
          if (s === 'online') setPhase('connected');
        },
      });
      attach(t);
      setPhase('hosting');
      const offer = await t.createOffer();
      setLocalCode(offer);
      makeQr(offer);
    } catch {
      setError('Не удалось создать соединение. Проверьте поддержку WebRTC.');
      setPhase('idle');
    } finally {
      setBusy(false);
    }
  };

  const startJoining = async () => {
    setError('');
    if (!remoteCode.trim()) {
      setError('Вставьте код-приглашение от партнёра.');
      return;
    }
    setBusy(true);
    try {
      const t = new P2PTransport('guest', {
        onStatus: (s) => {
          if (s === 'online') setPhase('connected');
        },
      });
      attach(t);
      setPhase('joining');
      const answer = await t.acceptOffer(remoteCode);
      setLocalCode(answer);
      makeQr(answer);
    } catch {
      setError('Код не подошёл. Убедитесь, что скопировали его целиком.');
      setPhase('idle');
    } finally {
      setBusy(false);
    }
  };

  const finishHosting = async () => {
    setError('');
    if (!answerCode.trim()) {
      setError('Вставьте код ответа от партнёра.');
      return;
    }
    try {
      await p2p.current?.acceptSignal(answerCode);
      setAnswerCode('');
      // Статус 'online' придёт по onStatus, когда откроется DataChannel
    } catch {
      setError('Ответ не подошёл. Скопируйте код от партнёра целиком.');
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  const reset = () => {
    p2p.current?.close();
    p2p.current = null;
    disconnect();
    setPhase('idle');
    setLocalCode('');
    setRemoteCode('');
    setAnswerCode('');
    setError('');
  };

  return createPortal(
    <div className="sync">
      <div className="sync__head">
        <div className="sync__title">
          <Link2 size={18} />
          <div>
            <b>Синхронизация</b>
            <span>
              {online
                ? 'Подключено — находки синхронизируются'
                : phase === 'idle'
                  ? 'Два устройства без сервера (WebRTC)'
                  : 'Устанавливаем соединение…'}
            </span>
          </div>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Закрыть">
          <X size={18} />
        </button>
      </div>

      <div className={`sync__status ${online ? 'is-online' : ''}`}>
        {online ? <Wifi size={16} /> : <WifiOff size={16} />}
        <span>{online ? 'Соединение установлено' : 'Не подключено'}</span>
        <span className={`sync__dot ${online ? 'is-on' : ''}`} />
      </div>

      <label className="sync__name">
        <span>Ваше имя</span>
        <div className="sync__name-row">
          <input
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="Например, Маша"
            maxLength={20}
          />
          <button
            className="sync__apply"
            onClick={() => setName(nameDraft.trim())}
            disabled={!nameDraft.trim() || nameDraft.trim() === me.name}
          >
            OK
          </button>
        </div>
      </label>

      {phase === 'idle' && (
        <div className="sync__modes">
          <button className="mode-btn" onClick={startHosting} disabled={busy}>
            <QrCode size={20} />
            <div>
              <b>Я создаю пару</b>
              <span>Получить код-приглашение для второго телефона</span>
            </div>
          </button>
          <div className="sync__join">
            <input
              value={remoteCode}
              onChange={(e) => setRemoteCode(e.target.value)}
              placeholder="Вставьте код-приглашение от партнёра"
              spellCheck={false}
            />
            <button className="mode-btn mode-btn--ghost" onClick={startJoining} disabled={busy}>
              <Smartphone size={18} />
              <div>
                <b>Подключиться</b>
                <span>Ввести код партнёра и получить ответ</span>
              </div>
            </button>
          </div>
          {error && <p className="sync__error">{error}</p>}
        </div>
      )}

      {phase === 'hosting' && !online && (
        <div className="sync__code">
          <p>
            <b>Шаг 1.</b> Покажите QR-код второму устройству — оно отсканирует его и пришлёт
            ответ.
          </p>
          {qrDataUrl ? (
            <div className="sync__qr">
              <img src={qrDataUrl} alt="QR-код приглашения" width={220} height={220} />
            </div>
          ) : (
            <div className="sync__code-box">
              <code>{localCode || 'Готовим код…'}</code>
            </div>
          )}
          <button
            className="sync__copy-text"
            onClick={() => copy(localCode)}
            disabled={!localCode}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            Скопировать текст
          </button>
          <p>
            <b>Шаг 2.</b> Вставьте сюда код-ответ, который пришлёт партнёр.
          </p>
          <div className="sync__join">
            <input
              value={answerCode}
              onChange={(e) => setAnswerCode(e.target.value)}
              placeholder="Код-ответ партнёра"
              spellCheck={false}
            />
            <button className="mode-btn" onClick={finishHosting} disabled={busy}>
              <Wifi size={18} />
              <div>
                <b>Соединить</b>
                <span>Завершить рукопожатие</span>
              </div>
            </button>
          </div>
          {error && <p className="sync__error">{error}</p>}
          <p className="sync__waiting">
            <RefreshCw size={14} className="spin" /> Ждём ответ партнёра…
          </p>
          <button className="sync__reset" onClick={reset}>
            Отмена
          </button>
        </div>
      )}

      {phase === 'joining' && !online && (
        <div className="sync__code">
          <p>
            <b>Готово!</b> Покажите этот QR-код тому, кто создавал пару.
          </p>
          {qrDataUrl ? (
            <div className="sync__qr">
              <img src={qrDataUrl} alt="QR-код ответа" width={220} height={220} />
            </div>
          ) : (
            <div className="sync__code-box">
              <code>{localCode || 'Готовим ответ…'}</code>
            </div>
          )}
          <button
            className="sync__copy-text"
            onClick={() => copy(localCode)}
            disabled={!localCode}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            Скопировать текст
          </button>
          <p className="sync__waiting">
            <RefreshCw size={14} className="spin" /> Ждём, пока партнёр вставит ваш код…
          </p>
          <button className="sync__reset" onClick={reset}>
            Отмена
          </button>
        </div>
      )}

      {online && (
        <div className="sync__connected">
          <Check size={18} />
          <div>
            <b>Вы в паре</b>
            <span>Лайки и находки летят на оба устройства мгновенно.</span>
          </div>
          <button className="sync__reset" onClick={reset}>
            Разорвать
          </button>
        </div>
      )}

      <p className="sync__note">
        Без сервера: устройства соединяются напрямую по WebRTC. Коды — это «сигнализация»
        (offer/answer), их переносит человек. Если открыть приложение в двух вкладках одного
        браузера, оно синхронизируется само через BroadcastChannel — удобно для проверки.
      </p>
    </div>,
    document.body,
  );
}