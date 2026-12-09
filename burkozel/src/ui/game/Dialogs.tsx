import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { Modal } from '../components/Modal';

/** "Leave the game?" (menu button / Android back). Online, leaving loses the game. */
export function ExitDialog() {
  const t = useT();
  const open = useGame((s) => s.exitDialog);
  const setExitDialog = useGame((s) => s.setExitDialog);
  const leave = useGame((s) => s.leaveToMenu);
  const online = useGame((s) => !!s.online);
  return (
    <Modal open={open}>
      <div className="mb-1 text-[19px] font-black text-[#2b3440]">{t('exitQuestion')}</div>
      <p className="mb-4 text-[14px] font-semibold text-[#5d6673]">{t(online ? 'exitNoteOnline' : 'exitNote')}</p>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-action btn-action-sm" onClick={() => setExitDialog(false)}>
          {t('no')}
        </button>
        <button type="button" className="btn-action btn-action-sm" style={{ color: '#d9283b' }} onClick={leave}>
          {t('yes')}
        </button>
      </div>
    </Modal>
  );
}
