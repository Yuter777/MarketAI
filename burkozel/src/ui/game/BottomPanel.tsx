import { useLayoutEffect, useRef } from 'react';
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
import { TimerFrame } from './TimerFrame';

/** Makes a one-line button's text smaller (down to `min` px) until it fits, instead of cutting it with "…". */
function useFitText(text: string, min: number) {
  const ref = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      const el = ref.current;
      const label = el?.firstElementChild as HTMLElement | null;
      if (!el || !label) return;
      el.style.fontSize = '';
      // (a button's own scrollWidth does not show the overflow, so the label's width is measured)
      const cs = getComputedStyle(el);
      const room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const need = label.getBoundingClientRect().width;
      if (room > 0 && need > room) el.style.fontSize = `${Math.max(min, Math.floor((parseFloat(cs.fontSize) * room) / need) - 0.5)}px`;
    };
    fit();
    // measured again once the font has loaded (it is wider than the fallback)
    let alive = true;
    void document.fonts?.ready.then(() => alive && fit());
    return () => {
      alive = false;
    };
  }, [text, min]);
  return ref;
}

export interface Act {
  label: string;
  onClick: () => void;
  /** A smaller button (long words). */
  small?: boolean;
}

export interface PanelActions {
  /** The big button on the left of the panel. */
  main: Act | null;
  /** A second choice (No, Pass) on the right of the panel. */
  second: Act | null;
  note: { text: string; red: boolean } | null;
  /** The main button may also be pressed by tapping anywhere on the table (not for yes/no questions). */
  tapAnywhere: boolean;
}

/** What the human can do now: the panel's buttons, or a short note. */
export function usePanelActions(g: GameState | null): PanelActions {
  const t = useT();
  const selected = useGame((s) => s.selected);
  const intro = useGame((s) => s.intro);
  const play = useGame((s) => s.play);
  const tapTable = useGame((s) => s.tapTable);
  const tapScreen = useGame((s) => s.tapScreen);
  const online = useGame((s) => !!s.online);
  const collect = useSettings((s) => s.collect);
  const none: PanelActions = { main: null, second: null, note: null, tapAnywhere: false };
  if (!g || intro !== 'done' || g.phase === 'gameOver') return none;
  if (g.teams[g.players[HUMAN].team].out || hasForfeited(g, HUMAN) || !g.active[HUMAN]) return none;
  if (g.phase === 'roundEnd') {
    // offline the next round starts at once on a tap (online the server starts it)
    return online ? none : { ...none, main: { label: `${t('nextRound')}\u00a0▶`, onClick: tapScreen, small: true }, tapAnywhere: true };
  }
  const myTurn = isHumanTurn(g);
  const combo = comboKindForHuman(g);
  if (g.phase === 'redeal' && g.turn === HUMAN) {
    return {
      main: { label: t('actRedealYes'), onClick: () => play({ type: 'redeal', player: HUMAN, redeal: true }) },
      second: { label: t('actNo'), onClick: () => play({ type: 'redeal', player: HUMAN, redeal: false }) },
      note: null,
      tapAnywhere: false,
    };
  }
  if (combo) {
    return {
      main: { label: `${t(`combo_${combo}` as TKey)}!`, onClick: () => play({ type: 'combo', player: HUMAN, declare: true }) },
      second: { label: t('passCombo'), onClick: () => play({ type: 'combo', player: HUMAN, declare: false }) },
      note: null,
      tapAnywhere: false,
    };
  }
  if (myTurn && g.phase === 'lead') {
    if (selected.length > 0) return { ...none, main: { label: `${t('actLead')} · ${sumPoints(selected)}`, onClick: tapTable }, tapAnywhere: true };
    return { ...none, note: { text: t('yourTurnShort'), red: true } };
  }
  if (myTurn && g.phase === 'follow' && g.trick) {
    const need = g.trick.count;
    if (selected.length === need) {
      const beats = findCover(bestPlay(g.trick).cards, selected, g.trump) !== null;
      return { ...none, main: { label: t(beats ? 'actBeat' : 'actThrow'), onClick: tapTable }, tapAnywhere: true };
    }
    if (selected.length > 0) return { ...none, note: { text: t('actPickMore', { n: need - selected.length }), red: true } };
    return { ...none, note: { text: t('yourTurnShort'), red: true } };
  }
  if (g.phase === 'trickEnd' && collect === 'tap' && !online) {
    return { ...none, main: { label: t('actCollect'), onClick: tapTable }, tapAnywhere: true };
  }
  return none;
}

/**
 * White bar along the bottom: on the left what to do now (a button, or "Your turn"),
 * in the middle the human's own avatar (with the running frame on their turn), on the
 * right the card points they have taken this round.
 */
export function BottomPanel({ g, L }: { g: GameState; L: TableGeom }) {
  const t = useT();
  const intro = useGame((s) => s.intro);
  const online = useGame((s) => s.online);
  const name = useProfile((s) => s.name);
  const { main, second, note } = usePanelActions(g);
  const mainRef = useFitText(main && !main.small ? main.label : '', 15);

  const team = g.players[HUMAN].team;
  const meOut = g.teams[team].out || hasForfeited(g, HUMAN) || !g.active[HUMAN];
  const myTurn = isHumanTurn(g);
  const combo = comboKindForHuman(g);
  const redealMine = g.phase === 'redeal' && g.turn === HUMAN;
  const actingNow = intro === 'done' && !meOut && (myTurn || !!combo || redealMine);
  const tally = humanTally(g);

  const A = L.me.size;
  const panelBottom = L.h;
  return (
    <div className="absolute z-[50]" style={{ left: 0, top: L.panelTop, width: L.w, height: panelBottom - L.panelTop }}>
      <div className="relative flex items-center" style={{ height: L.panelH }}>
        {/* what to do now */}
        <div className="flex h-full min-w-0 flex-1 items-center justify-start pl-2 pr-2">
          {main ? (
            <button ref={main.small ? undefined : mainRef} type="button" data-testid="action" className={['btn-action max-w-full', main.small ? 'btn-action-sm btn-action-wrap' : 'truncate'].join(' ')} onClick={main.onClick}>
              <span>{main.label}</span>
            </button>
          ) : note ? (
            <span className={['truncate text-[21px] font-extrabold leading-none', note.red ? 'text-[#d9283b]' : 'text-[#5d6673]'].join(' ')}>{note.text}</span>
          ) : g.phase === 'roundEnd' && intro === 'done' && !meOut && online ? (
            <NextRoundIn at={online.deadlineAt} />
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
        </div>
        {/* the second choice, or the score */}
        <div className="flex h-full min-w-0 flex-1 items-center justify-end pl-2 pr-2">
          {second ? (
            <button type="button" data-testid="action-2" className="btn-action btn-action-sm" onClick={second.onClick}>
              {second.label}
            </button>
          ) : (
            <div className="text-right leading-tight text-[#2b3440]" data-testid="my-take">
              <div className="text-[20px] font-black tabular-nums">
                {tally.known}
                {tally.hidden ? '+' : ''}
                <span className="ml-1 text-[13px] font-bold text-[#8a929c]">{t('pts')}</span>
              </div>
              <div className="text-[13px] font-bold tabular-nums text-[#5d6673]">
                {tally.tricks} {t('tricksShort')}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NextRoundIn({ at }: { at: number }) {
  const t = useT();
  const s = useSecondsLeft(at);
  return <span className="text-[16px] font-extrabold text-[#5d6673]">{t('nextRoundIn', { n: s })}</span>;
}
