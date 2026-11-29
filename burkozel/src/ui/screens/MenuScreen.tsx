import { motion } from 'framer-motion';
import { useState } from 'react';
import { makeCard } from '../../engine/deck';
import { useT, type Lang } from '../../i18n';
import { useGame } from '../../store/gameStore';
import { useSettings } from '../../store/settings';
import { CardFace } from '../components/Card';
import { Icon } from '../components/Icon';
import { TABLE_BG } from './GameScreen';

const LOGO = [makeCard(0, 8), makeCard(3, 7), makeCard(2, 6), makeCard(1, 8)];

export function MenuScreen() {
  const t = useT();
  const { newGame, resume, setScreen, hasSave } = useGame.getState();
  const [canResume] = useState(hasSave);
  const tableColor = useSettings((s) => s.tableColor);
  const lang = useSettings((s) => s.lang);
  const setSetting = useSettings((s) => s.set);
  const short = Math.min(window.innerWidth, window.innerHeight);
  const cw = Math.round(Math.max(48, Math.min(96, short * 0.17)));

  const items: { label: string; icon: Parameters<typeof Icon>[0]['name']; onClick: () => void; primary?: boolean }[] = [
    ...(canResume ? [{ label: t('continue'), icon: 'play' as const, onClick: resume, primary: true }] : []),
    { label: canResume ? t('newGame') : t('play'), icon: 'cards', onClick: newGame, primary: !canResume },
    { label: t('settings'), icon: 'gear', onClick: () => setScreen('settings') },
    { label: t('rules'), icon: 'book', onClick: () => setScreen('rules') },
    { label: t('stats'), icon: 'chart', onClick: () => setScreen('stats') },
  ];

  return (
    <div className="fixed inset-0 overflow-y-auto text-white" style={{ background: TABLE_BG[tableColor] }}>
      <div className="felt-texture pointer-events-none fixed inset-0" />
      <div className="safe-x relative mx-auto flex min-h-full max-w-4xl flex-col items-center justify-center gap-6 px-4 py-4 sm:flex-row sm:gap-12">
        <div className="flex flex-col items-center">
          <div className="relative mb-2" style={{ width: cw * 2.6, height: cw * 1.75 }}>
            {LOGO.map((c, i) => (
              <motion.div
                key={c}
                className="absolute bottom-0 drop-shadow-xl"
                style={{ left: cw * 0.8, transformOrigin: '50% 110%' }}
                initial={{ rotate: 0, opacity: 0, y: 20 }}
                animate={{ rotate: (i - 1.5) * 16, opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.08, type: 'spring', stiffness: 200, damping: 18 }}
              >
                <CardFace card={c} width={cw} />
              </motion.div>
            ))}
          </div>
          <h1 className="text-4xl font-black tracking-tight drop-shadow-lg sm:text-5xl">{t('appName')}</h1>
          <p className="mt-1 text-center text-sm text-white/75">{t('tagline')}</p>
          <div className="mt-3 flex gap-1 rounded-full bg-black/30 p-1">
            {(['uz', 'ru', 'en'] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setSetting('lang', l)}
                className={['rounded-full px-3 py-1 text-xs font-bold uppercase', lang === l ? 'bg-amber-400 text-black' : 'text-white/80'].join(' ')}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="flex w-full max-w-xs flex-col gap-2">
          {items.map((it, i) => (
            <motion.button
              key={it.label}
              type="button"
              onClick={it.onClick}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.05 }}
              className={[
                'flex min-h-[46px] items-center gap-3 rounded-xl px-4 text-left text-[16px] font-semibold shadow-lg',
                it.primary ? 'bg-amber-400 text-black hover:bg-amber-300' : 'bg-black/35 hover:bg-black/50',
              ].join(' ')}
            >
              <Icon name={it.icon} />
              {it.label}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}
