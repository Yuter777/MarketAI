import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { GameState } from '../../engine/types';
import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import { Avatar, avatarKind } from '../components/Avatar';
import { Icon } from '../components/Icon';
import type { TableLayout } from '../layout';
import { teamName } from '../names';
import { SPEED } from '../useGameDriver';
import { HUMAN } from './logic';

/** A number that counts up from 0 once it appears. */
export function CountUp({ value, delay = 0, duration = 0.9 }: { value: number; delay?: number; duration?: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let raf = 0;
    const timer = setTimeout(() => {
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / (duration * 1000 * SPEED));
        // ease-out so the last points tick in slowly
        setShown(Math.round(value * (1 - Math.pow(1 - k, 3))));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, delay * 1000 * SPEED);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [value, delay, duration]);
  return <>{shown}</>;
}

interface Row {
  team: number;
  seat: number;
  name: string;
  points: number;
  tricks: number;
  penalty: number;
  total: number;
  winner: boolean;
  out: boolean;
  mine: boolean;
}

function rowsFor(g: GameState, lang: Parameters<typeof teamName>[2]): Row[] {
  const r = g.roundResult!;
  return r.activeTeams
    .map((team) => {
      const members = g.teams[team].members;
      return {
        team,
        seat: members[0],
        name: teamName(g, team, lang),
        points: r.points[team],
        tricks: members.reduce((a, m) => a + g.tricksWon[m], 0),
        penalty: r.penalties[team],
        total: r.totals[team],
        winner: r.winners.includes(team),
        out: r.eliminated.includes(team),
        mine: members.includes(HUMAN),
      };
    })
    .sort((a, b) => b.points - a.points);
}

/**
 * End of a round: everyone's card points (counting up, with a bar out of 120),
 * tricks taken, the penalty they got and their running total.
 */
export function RoundSummary({ g, L, footer }: { g: GameState; L: TableLayout; footer?: React.ReactNode }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const r = g.roundResult;
  if (!r) return null;
  const rows = rowsFor(g, lang);
  const limit = g.settings.penaltyLimit;
  const width = Math.min(L.w - 24, 420);
  const avatar = Math.round(Math.min(40, L.w * 0.1));

  return (
    <motion.div
      className="pointer-events-none absolute z-[85] rounded-3xl bg-[#0d1f33]/80 p-3 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-sm"
      style={{ left: (L.w - width) / 2, top: Math.max(L.top + 60, L.trick.y - 10), width }}
      initial={{ opacity: 0, scale: 0.85, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: 0.9 * SPEED, type: 'spring', stiffness: 260, damping: 22 }}
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="text-[17px] font-black">{t('roundTitle', { n: r.round })}</div>
        {r.multiplier > 1 && <div className="rounded-full bg-amber-400 px-2 text-[13px] font-black text-black">×{r.multiplier}</div>}
      </div>
      {r.egg && <div className="mb-2 rounded-xl bg-amber-400/15 px-3 py-1.5 text-center text-[14px] font-bold text-amber-200">{t('egg', { n: g.nextMultiplier })}</div>}
      <div className="flex flex-col gap-1.5">
        {rows.map((row, i) => {
          const delay = 1.0 + i * 0.12;
          return (
            <motion.div
              key={row.team}
              className={[
                'flex items-center gap-2.5 rounded-2xl px-2 py-1.5',
                row.winner ? 'bg-amber-300/15 ring-1 ring-amber-300/60' : 'bg-white/[0.06]',
                row.mine ? 'outline outline-1 outline-sky-300/50' : '',
              ].join(' ')}
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: delay * SPEED, duration: 0.3 }}
            >
              <div className="relative shrink-0">
                <Avatar kind={avatarKind(row.seat)} size={avatar} dim={row.out} />
                {row.winner && (
                  <div className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-amber-400 text-black shadow">
                    <Icon name="trophy" size={13} />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[15px] font-extrabold">{row.name}</span>
                  <span className="shrink-0 text-[22px] font-black tabular-nums leading-none text-white">
                    <CountUp value={row.points} delay={delay + 0.15} />
                    <span className="ml-0.5 text-[11px] font-bold text-white/55">{t('pts')}</span>
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className={['h-full rounded-full', row.winner ? 'bg-amber-300' : row.points <= 30 ? 'bg-rose-400' : 'bg-sky-300'].join(' ')}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, (row.points / 120) * 100)}%` }}
                    transition={{ delay: (delay + 0.15) * SPEED, duration: 0.9 * SPEED, ease: 'easeOut' }}
                  />
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[12px] font-bold text-white/60">
                  <span>{t('tricksN', { n: row.tricks })}</span>
                  <span className="flex items-center gap-1.5">
                    {row.out ? (
                      <span className="rounded bg-rose-600/90 px-1.5 text-[11px] font-black uppercase text-white">{t('out')}</span>
                    ) : null}
                    <span className={row.penalty > 0 ? 'text-rose-300' : 'text-emerald-300'}>{row.penalty > 0 ? `+${row.penalty}` : '0'}</span>
                    <span className="text-white/45">·</span>
                    <span className={row.total >= limit ? 'text-rose-300' : 'text-white/75'}>
                      {row.total}/{limit}
                    </span>
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
      {footer && <div className="pointer-events-auto mt-3">{footer}</div>}
    </motion.div>
  );
}

/** Final table at the end of the game: places by penalty total, rounds won, who is out. */
export function FinalStandings({ g, width }: { g: GameState; width: number }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const limit = g.settings.penaltyLimit;
  const rows = g.teams
    .map((team, i) => ({
      team: i,
      seat: team.members[0],
      name: teamName(g, i, lang),
      total: team.penalty,
      out: team.out,
      won: g.history.filter((h) => h.winners.includes(i)).length,
      mine: team.members.includes(HUMAN),
    }))
    .sort((a, b) => Number(a.out) - Number(b.out) || a.total - b.total);
  return (
    <div className="rounded-3xl bg-[#0d1f33]/80 p-3 text-left shadow-2xl ring-1 ring-white/10" style={{ width }}>
      <div className="mb-2 px-1 text-[15px] font-black text-white/85">{t('finalStandings')}</div>
      <div className="flex flex-col gap-1.5">
        {rows.map((row, i) => (
          <motion.div
            key={row.team}
            className={['flex items-center gap-2.5 rounded-2xl px-2 py-1.5', i === 0 ? 'bg-amber-300/15 ring-1 ring-amber-300/60' : 'bg-white/[0.06]', row.mine ? 'outline outline-1 outline-sky-300/50' : ''].join(' ')}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.12 }}
          >
            <div className="w-5 text-center text-[16px] font-black text-white/70">{i + 1}</div>
            <Avatar kind={avatarKind(row.seat)} size={34} dim={row.out} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-extrabold text-white">{row.name}</div>
              <div className="flex items-center gap-1 text-[12px] font-bold text-white/60">
                <Icon name="trophy" size={12} /> {t('roundsWonN', { n: row.won })}
              </div>
            </div>
            <div className="text-right">
              <div className={['text-[18px] font-black tabular-nums', row.out ? 'text-rose-300' : 'text-white'].join(' ')}>
                {row.total}/{limit}
              </div>
              {row.out && <div className="text-[11px] font-black uppercase text-rose-300">{t('out')}</div>}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
