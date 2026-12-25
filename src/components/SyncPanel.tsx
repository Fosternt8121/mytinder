import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Heart, Radar, X } from 'lucide-react';
import { useApp } from '../store/useApp';

/**
 * Панель пары — без кодов и QR. Устройства находят друг друга сами:
 * здесь только имя, живой индикатор связи и эффект «радарa».
 */
export function SyncPanel({ onClose }: { onClose: () => void }) {
  const connStatus = useApp((s) => s.connStatus);
  const me = useApp((s) => s.me);
  const setName = useApp((s) => s.setName);
  const [nameDraft, setNameDraft] = useState(me.name);

  const online = connStatus === 'online';
  const searching = connStatus === 'connecting';

  return createPortal(
    <div className="sync">
      <div className="sync__head">
        <div className="sync__title">
          <Heart size={18} />
          <div>
            <b>Ваша пара</b>
            <span>
              {online
                ? 'Связь установлена'
                : searching
                  ? 'Ищем второе устройство…'
                  : 'Ожидание подключения'}
            </span>
          </div>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Закрыть">
          <X size={18} />
        </button>
      </div>

      <div className={`sync__radar ${online ? 'is-online' : ''}`} aria-hidden="true">
        {searching && (
          <>
            <span className="radar-wave" />
            <span className="radar-wave radar-wave--2" />
            <span className="radar-wave radar-wave--3" />
          </>
        )}
        <span className="sync__radar-core">
          {online ? <Heart size={38} fill="currentColor" /> : <Radar size={38} />}
        </span>
      </div>

      <p className="sync__hint">
        {online
          ? 'Вы в паре — лайки и находки синхронизируются мгновенно.'
          : 'Откройте «Находку» на втором устройстве — они свяжутся автоматически, без кодов и паролей.'}
      </p>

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

      <p className="sync__note">
        Устройства находят друг друга сами через зашифрованный канал — ничего
        вводить не нужно. Пара занимает ровно два места: ваше и её.
      </p>
    </div>,
    document.body,
  );
}