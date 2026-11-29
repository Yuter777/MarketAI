import { useT } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { Icon } from '../components/Icon';
import { Button, Modal } from '../components/Modal';
import { HUMAN } from '../handLogic';
import { seatName, teamName } from '../names';

/** Blind-play and redeal questions for the human. */
export function PromptDialogs() {
  const t = useT();
  const game = useGame((s) => s.game);
  const play = useGame((s) => s.play);
  if (!game) return null;
  const blindAsk = game.phase === 'blind' && game.turn === HUMAN;
  const redealAsk = game.phase === 'redeal' && game.turn === HUMAN;
  return (
    <>
      <Modal open={blindAsk}>
        <div className="mb-1 flex items-center gap-2 text-lg font-bold">
          <Icon name="eyeOff" /> {t('blindPlay')}
        </div>
        <p className="mb-1">{t('blindQuestion')}</p>
        <p className="mb-4 text-sm text-white/70">{t('blindNote')}</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => play({ type: 'blind', player: HUMAN, blind: false })}>
            {t('no')}
          </Button>
          <Button onClick={() => play({ type: 'blind', player: HUMAN, blind: true })}>{t('yes')}</Button>
        </div>
      </Modal>
      <Modal open={redealAsk}>
        <div className="mb-2 text-lg font-bold">{t('redeal')}</div>
        <p className="mb-4">{t('redealQuestion')}</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => play({ type: 'redeal', player: HUMAN, redeal: false })}>
            {t('no')}
          </Button>
          <Button onClick={() => play({ type: 'redeal', player: HUMAN, redeal: true })}>{t('yes')}</Button>
        </div>
      </Modal>
    </>
  );
}

function PenaltyTable() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const game = useGame((s) => s.game)!;
  const r = game.roundResult;
  if (!r) return null;
  const limit = game.settings.penaltyLimit;
  const rows = game.teams.map((team, i) => ({ i, team }));
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-white/60">
          <th className="py-1 font-medium" />
          <th className="py-1 text-right font-medium">{t('points')}</th>
          <th className="py-1 text-right font-medium">{t('thisRound')}</th>
          <th className="py-1 text-right font-medium">{t('total')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ i, team }) => {
          const played = r.activeTeams.includes(i);
          const winner = r.winners.includes(i);
          const mine = team.members.includes(HUMAN);
          return (
            <tr key={i} className={['border-t border-white/10', mine ? 'bg-white/5' : '', team.out && !r.eliminated.includes(i) ? 'opacity-40' : ''].join(' ')}>
              <td className="py-1.5 pr-2 font-semibold">
                <span className="inline-flex items-center gap-1">
                  {winner && <Icon name="trophy" size={15} className="text-amber-300" />}
                  {teamName(game, i, lang)}
                </span>
              </td>
              <td className="py-1.5 text-right tabular-nums">{played ? r.points[i] : '—'}</td>
              <td className={['py-1.5 text-right tabular-nums font-semibold', r.penalties[i] > 0 ? 'text-rose-300' : 'text-emerald-300'].join(' ')}>
                {played ? (r.penalties[i] > 0 ? `+${r.penalties[i]}` : '0') : '—'}
              </td>
              <td className="py-1.5 text-right tabular-nums">
                <span className={team.penalty >= limit ? 'font-bold text-rose-400' : ''}>
                  {team.penalty}/{limit}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function RoundResultDialog() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const game = useGame((s) => s.game);
  const play = useGame((s) => s.play);
  const newGame = useGame((s) => s.newGame);
  const leave = useGame((s) => s.leaveToMenu);
  if (!game) return null;
  const r = game.roundResult;
  const open = game.phase === 'roundEnd' && !!r;
  const humanTeam = game.players[HUMAN].team;
  const humanJustOut = !!r && r.eliminated.includes(humanTeam);
  return (
    <Modal open={open} wide>
      {r && (
        <>
          <div className="mb-2 flex items-center justify-between">
            <div className="text-lg font-bold">
              {t('roundResult')} · {t('round', { n: r.round })}
            </div>
            {r.multiplier > 1 && <div className="rounded-full bg-amber-400 px-2 text-sm font-bold text-black">{t('multiplierNote', { n: r.multiplier })}</div>}
          </div>
          {r.egg && <div className="mb-2 rounded-lg bg-amber-400/15 px-3 py-2 text-amber-200">{t('egg', { n: game.nextMultiplier })}</div>}
          {r.buraWinner >= 0 && (
            <div className="mb-2 rounded-lg bg-amber-400/15 px-3 py-2 text-amber-200">
              {r.buraWinner === HUMAN ? t('youBuraWin') : t('buraWin', { name: seatName(r.buraWinner, lang) })}
            </div>
          )}
          {!r.egg && r.winners.length > 0 && r.buraWinner < 0 && (
            <div className="mb-2 text-emerald-300">{t('roundWinner', { name: r.winners.map((w) => teamName(game, w, lang)).join(', ') })}</div>
          )}
          <PenaltyTable />
          {r.eliminated
            .filter((e) => e !== humanTeam)
            .map((e) => (
              <div key={e} className="mt-2 text-sm text-rose-300">
                {t('eliminated', { name: teamName(game, e, lang) })}
              </div>
            ))}
          {humanJustOut && <div className="mt-2 font-semibold text-rose-300">{t('youEliminated')}</div>}
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            {humanJustOut ? (
              <>
                <Button variant="ghost" onClick={leave}>
                  {t('menu')}
                </Button>
                <Button variant="secondary" onClick={() => play({ type: 'nextRound' })}>
                  {t('watch')}
                </Button>
                <Button onClick={newGame}>{t('playAgain')}</Button>
              </>
            ) : (
              <Button onClick={() => play({ type: 'nextRound' })}>{t('nextRound')}</Button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}

export function GameOverDialog() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const game = useGame((s) => s.game);
  const newGame = useGame((s) => s.newGame);
  const setScreen = useGame((s) => s.setScreen);
  if (!game) return null;
  const open = game.phase === 'gameOver';
  const won = game.winnerTeam === game.players[HUMAN].team;
  return (
    <Modal open={open} wide>
      <div className="mb-1 text-center text-2xl font-extrabold">{won ? t('youWon') : t('youLost')}</div>
      {game.winnerTeam >= 0 && <div className="mb-3 text-center text-amber-200">{t('winnerIs', { name: teamName(game, game.winnerTeam, lang) })}</div>}
      {game.roundResult && <PenaltyTable />}
      <div className="mt-4 flex justify-center gap-2">
        <Button variant="secondary" onClick={() => setScreen('menu')}>
          {t('menu')}
        </Button>
        <Button onClick={newGame}>{t('playAgain')}</Button>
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
      <div className="mb-1 text-lg font-bold">{t('exitQuestion')}</div>
      <p className="mb-4 text-sm text-white/70">{t('exitNote')}</p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={() => setExitDialog(false)}>
          {t('no')}
        </Button>
        <Button onClick={leave}>{t('yes')}</Button>
      </div>
    </Modal>
  );
}
