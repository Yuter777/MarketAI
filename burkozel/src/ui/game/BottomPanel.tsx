import { sumPoints } from '../../engine/deck';
import { bestPlay, hasForfeited } from '../../engine/game';
import { findCover } from '../../engine/rules';
import type { GameState } from '../../engine/types';
import { useT, type TKey } from '../../i18n';
import { comboKindForHuman, useGame } from '../../store/gameStore';
import { useProfile } from '../../store/profile';
import { useSettings } from '../../store/settings';
import { SeatAvatar } from '../components/Avatar';
import type { TableGeom } from '../layout';
import { useSecondsLeft } from './Countdown';
import { HUMAN, humanTally, isHumanTurn } from './logic';
import { PenaltyBadge } from './SeatBits';
import { TimerFrame } from './TimerFrame';

interface Act {
  label: string;
  onClick: () => void;
}

/**
 * White bar along the bottom: on the left what to do now (a button, or "Your turn"),
 * in the middle the human's own avatar (with the running frame on their turn), on the
 * right their penalty and what they have taken.
 */
export function BottomPanel({ g, L }: { g: GameState; L: TableGeom }) {
  const t = useT();
  const selected = useGame((s) => s.selected);
  const intro = useGame((s) => s.intro);
  const play = useGame((s) => s.play);
  const tapTable = useGame((s) => s.tapTable);
  const online = useGame((s) => s.online);
  const collect = useSettings((s) => s.collect);
  const name = useProfile((s) => s.name);

  const team = g.players[HUMAN].team;
  const meOut = g.teams[team].out || hasForfeited(g, HUMAN) || !g.active[HUMAN];
  const myTurn = isHumanTurn(g);
  const combo = comboKindForHuman(g);
  const redealMine = g.phase === 'redeal' && g.turn === HUMAN;
  const actingNow = intro === 'done' && !meOut && (myTurn || !!combo || redealMine);
  const tally = humanTally(g);

  let main: Act | null = null;
  let second: Act | null = null;
  let note: { text: string; red: boolean } | null = null;
  if (intro === 'done' && g.phase !== 'gameOver' && !meOut) {
    if (redealMine) {
      main = { label: t('actRedealYes'), onClick: () => play({ type: 'redeal', player: HUMAN, redeal: true }) };
      second = { label: t('actNo'), onClick: () => play({ type: 'redeal', player: HUMAN, redeal: false }) };
    } else if (combo) {
      main = { label: `${t(`combo_${combo}` as TKey)}!`, onClick: () => play({ type: 'combo', player: HUMAN, declare: true }) };
      second = { label: t('passCombo'), onClick: () => play({ type: 'combo', player: HUMAN, declare: false }) };
    } else if (myTurn && g.phase === 'lead') {
      if (selected.length > 0) main = { label: `${t('actLead')} · ${sumPoints(selected)}`, onClick: tapTable };
      else note = { text: t('yourTurnShort'), red: true };
    } else if (myTurn && g.phase === 'follow' && g.trick) {
      const need = g.trick.count;
      if (selected.length === need) {
        const beats = findCover(bestPlay(g.trick).cards, selected, g.trump) !== null;
        main = { label: t(beats ? 'actBeat' : 'actThrow'), onClick: tapTable };
      } else if (selected.length > 0) note = { text: t('actPickMore', { n: need - selected.length }), red: true };
      else note = { text: t('yourTurnShort'), red: true };
    } else if (g.phase === 'trickEnd' && collect === 'tap' && !online) {
      main = { label: t('actCollect'), onClick: tapTable };
    }
  }

  const A = L.me.size;
  const panelBottom = L.h;
  return (
    <div className="absolute z-[50]" style={{ left: 0, top: L.panelTop, width: L.w, height: panelBottom - L.panelTop }}>
      <div className="relative flex items-center" style={{ height: L.panelH }}>
        {/* what to do now */}
        <div className="flex h-full min-w-0 flex-1 items-center justify-start pl-2 pr-2">
          {main ? (
            <button type="button" data-testid="action" className="btn-action max-w-full truncate" onClick={main.onClick}>
              {main.label}
            </button>
          ) : note ? (
            <span className={['truncate text-[21px] font-extrabold leading-none', note.red ? 'text-[#d9283b]' : 'text-[#5d6673]'].join(' ')}>{note.text}</span>
          ) : g.phase === 'roundEnd' && intro === 'done' && !meOut ? (
            <NextRound online={online?.deadlineAt ?? 0} />
          ) : null}
        </div>
        {/* own avatar */}
        <div className="relative shrink-0" style={{ width: A, height: A }}>
          <SeatAvatar seat={HUMAN} size={A} dim={meOut} />
          <div className="avatar-name">{name.trim() || t('you')}</div>
          {actingNow && (
            <TimerFrame
              key={`${online?.deadlineAt ?? 'off'}`}
              size={A}
              totalMs={online ? online.deadlineTotal : 0}
              leftMs={online ? Math.max(0, online.deadlineAt - Date.now()) : 0}
            />
          )}
          <PenaltyBadge value={g.teams[team].penalty} limit={g.settings.penaltyLimit} size={A} />
        </div>
        {/* the second choice, or the score */}
        <div className="flex h-full min-w-0 flex-1 items-center justify-end pl-2 pr-2">
          {second ? (
            <button type="button" data-testid="action-2" className="btn-action btn-action-sm" onClick={second.onClick}>
              {second.label}
            </button>
          ) : (
            <div className="text-right leading-tight text-[#2b3440]">
              <div className="text-[20px] font-black tabular-nums">
                {g.teams[team].penalty}
                <span className="text-[14px] font-bold text-[#8a929c]">/{g.settings.penaltyLimit}</span>
                <span className="ml-1 text-[12px] font-bold text-[#8a929c]">{t('penaltyLabel')}</span>
              </div>
              <div className="text-[13px] font-bold tabular-nums text-[#5d6673]">
                {tally.tricks} {t('tricksShort')} · {tally.known}
                {tally.hidden ? '+' : ''} {t('pts')}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NextRound({ online }: { online: number }) {
  const t = useT();
  const tapScreen = useGame((s) => s.tapScreen);
  const s = useSecondsLeft(online);
  if (online) return <span className="text-[16px] font-extrabold text-[#5d6673]">{t('nextRoundIn', { n: s })}</span>;
  return (
    <button type="button" className="btn-action btn-action-sm" onClick={tapScreen}>
      {t('nextRound')} ▶
    </button>
  );
}
