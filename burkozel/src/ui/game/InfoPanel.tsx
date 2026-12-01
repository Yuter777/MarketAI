import { sumPoints } from '../../engine/deck';
import type { GameState } from '../../engine/types';
import { useT, type TKey } from '../../i18n';
import { comboKindForHuman, useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import type { TableLayout } from '../layout';
import { seatName } from '../names';
import { useSecondsLeft } from './Countdown';
import { HUMAN, humanTally, isHumanTurn, trickComposition, trickIsOurs } from './logic';

const HIDDEN = '▒';

/** Strip above the hand: whose turn, points on the table / selected, and the human's tally. */
export function InfoPanel({ g, L, thinkingSeat }: { g: GameState; L: TableLayout; thinkingSeat: number }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const selected = useGame((s) => s.selected);
  const play = useGame((s) => s.play);
  const combo = comboKindForHuman(g);
  const myTurn = isHumanTurn(g);
  const tally = humanTally(g);
  const comp = trickComposition(g);
  const ours = trickIsOurs(g);
  const r = L.info;

  const deadlineAt = useGame((s) => s.online?.deadlineAt ?? 0);
  let left: React.ReactNode = null;
  if (combo) left = <span className="text-amber-200">{t(`combo_${combo}` as TKey)}!</span>;
  else if (myTurn)
    left = (
      <span className="whitespace-nowrap rounded-md bg-white px-1.5 py-0.5 text-[13px] text-[#1d3557]">
        {t('yourTurn')}
        {deadlineAt > 0 && <TurnSeconds until={deadlineAt} />}
      </span>
    );
  else if (thinkingSeat > 0) left = <span className="text-white/55">{t('thinking', { name: seatName(thinkingSeat, lang) })}</span>;

  let center: React.ReactNode = null;
  if (selected.length > 0 && myTurn) {
    center = <span className="text-[20px] font-black text-[#7ed957]">{sumPoints(selected)}</span>;
  } else if (comp.length > 0) {
    center = (
      <span className={['font-black tabular-nums', ours ? 'text-[#7ed957]' : 'text-[#ff6b6b]'].join(' ')}>
        {comp.map((v, i) => (
          <span key={i}>
            {i > 0 && <span className="text-white/60"> + </span>}
            {v === null ? <span className="text-white/70">{HIDDEN}</span> : v}
          </span>
        ))}
      </span>
    );
  }

  return (
    <div
      className="absolute z-30 flex items-center justify-between gap-2 rounded-full bg-black/25 px-3 text-[14px] font-extrabold text-white"
      style={{ left: r.x, top: r.y, width: r.w, height: r.h }}
    >
      <div className="min-w-0 flex-1 overflow-hidden">{left}</div>
      <div className="shrink-0 truncate text-[17px]">{center}</div>
      <div className="flex min-w-0 flex-1 justify-end">
        {combo ? (
          <button
            type="button"
            className="rounded-lg border border-[#d9c24a]/70 px-2.5 py-1 text-[13px] text-white/90"
            onClick={() => play({ type: 'combo', player: HUMAN, declare: false })}
          >
            {t('passCombo')}
          </button>
        ) : (
          <span className="tabular-nums text-white/85" title="tricks / points">
            {tally.tricks}/{tally.known}
            {tally.hidden && <span className="text-white/60">{HIDDEN}</span>}
          </span>
        )}
      </div>
    </div>
  );
}

/** Online: seconds left to move (the computer moves for a player who waits too long). */
function TurnSeconds({ until }: { until: number }) {
  const s = useSecondsLeft(until);
  if (s > 20) return null;
  return <span className={['ml-1 font-black tabular-nums', s <= 5 ? 'text-rose-600' : 'text-[#1d3557]/70'].join(' ')}>{s}</span>;
}
