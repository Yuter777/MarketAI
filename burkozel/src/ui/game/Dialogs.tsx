import type { GameState } from '../../engine/types';
import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { GoldButton, Modal } from '../components/Modal';
import { HUMAN } from './logic';

export function BlindDialog({ g }: { g: GameState }) {
  const t = useT();
  const play = useGame((s) => s.play);
  const intro = useGame((s) => s.intro);
  const open = g.phase === 'blind' && g.turn === HUMAN && intro === 'tap';
  return (
    <Modal open={open}>
      <div className="mb-1 text-lg font-black text-[#f5e04a]">{t('rowBlind')}</div>
      <p className="mb-1">{t('blindQuestion')}</p>
      <p className="mb-4 text-sm text-white/70">{t('blindNote')}</p>
      <div className="flex justify-end gap-2">
        <GoldButton onClick={() => play({ type: 'blind', player: HUMAN, blind: false })}>{t('no')}</GoldButton>
        <GoldButton onClick={() => play({ type: 'blind', player: HUMAN, blind: true })}>{t('yes')}</GoldButton>
      </div>
    </Modal>
  );
}

export function RedealDialog({ g }: { g: GameState }) {
  const t = useT();
  const play = useGame((s) => s.play);
  const intro = useGame((s) => s.intro);
  const open = g.phase === 'redeal' && g.turn === HUMAN && intro === 'done';
  return (
    <Modal open={open}>
      <div className="mb-1 text-lg font-black text-[#f5e04a]">{t('rowRedeal')}</div>
      <p className="mb-4">{t('redealQuestion')}</p>
      <div className="flex justify-end gap-2">
        <GoldButton onClick={() => play({ type: 'redeal', player: HUMAN, redeal: false })}>{t('no')}</GoldButton>
        <GoldButton onClick={() => play({ type: 'redeal', player: HUMAN, redeal: true })}>{t('yes')}</GoldButton>
      </div>
    </Modal>
  );
}

export function ExitDialog() {
  const t = useT();
  const open = useGame((s) => s.exitDialog);
  const setExitDialog = useGame((s) => s.setExitDialog);
  const leave = useGame((s) => s.leaveToMenu);
  return (
    <Modal open={open}>
      <div className="mb-1 text-lg font-black text-[#f5e04a]">{t('exitQuestion')}</div>
      <p className="mb-4 text-sm text-white/75">{t('exitNote')}</p>
      <div className="flex justify-end gap-2">
        <GoldButton onClick={() => setExitDialog(false)}>{t('no')}</GoldButton>
        <GoldButton onClick={leave}>{t('yes')}</GoldButton>
      </div>
    </Modal>
  );
}

/** First game only: a paper note with the two-step control. */
export function HintDialog() {
  const t = useT();
  const hintSeen = useSettings((s) => s.hintSeen);
  const set = useSettings((s) => s.set);
  const intro = useGame((s) => s.intro);
  const open = !hintSeen && intro === 'done';
  return (
    <Modal open={open} paper>
      <button type="button" className="block w-full text-left" onClick={() => set('hintSeen', true)}>
        <div className="mb-3 text-center text-xl font-black">{t('hintTitle')}</div>
        <p className="mb-2 text-[16px] font-bold leading-snug">{t('hint1')}</p>
        <p className="mb-2 text-[16px] font-bold leading-snug">{t('hint2')}</p>
        <p className="text-[14px] leading-snug opacity-80">{t('hint3')}</p>
      </button>
    </Modal>
  );
}
