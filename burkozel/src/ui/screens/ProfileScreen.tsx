import { useState } from 'react';
import { useT } from '../../i18n';
import { useCloud } from '../../store/cloud';
import { useGame } from '../../store/gameStore';
import { AVATAR_COUNT, MISSIONS, avatarUnlockLevel, levelInfo, useProfile } from '../../store/profile';
import { useStats } from '../../store/stats';
import { Avatar } from '../components/Avatar';
import { Coin } from '../components/Coin';
import { GoldButton, Modal } from '../components/Modal';
import { ScreenShell } from '../components/ScreenShell';

function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="mb-3 rounded-2xl bg-black/15 p-3.5 ring-1 ring-white/15">
      {title && <h2 className="font-display mb-2 text-[23px] leading-none text-white">{title}</h2>}
      {children}
    </section>
  );
}

function AvatarPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const p = useProfile();
  const level = levelInfo(p.xp).level;
  return (
    <Modal open={open}>
      <div className="mb-3 text-center text-lg font-black">{t('chooseAvatar')}</div>
      <div className="grid max-h-[60vh] grid-cols-4 gap-3 overflow-y-auto p-1">
        {Array.from({ length: AVATAR_COUNT }, (_, i) => i + 1).map((n) => {
          const need = avatarUnlockLevel(n);
          const locked = need > level;
          return (
            <button
              key={n}
              type="button"
              disabled={locked}
              onClick={() => {
                p.setAvatar(n);
                onClose();
              }}
              className="relative grid place-items-center"
            >
              <Avatar n={n} size={60} ring={p.avatar === n ? 'gold' : 'none'} dim={locked} />
              {locked && <span className="absolute bottom-0 rounded-full bg-black/80 px-1.5 text-[10px] font-black">{t('lockedLevel', { n: need })}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex justify-center">
        <GoldButton onClick={onClose}>{t('close')}</GoldButton>
      </div>
    </Modal>
  );
}

function CloudPanel() {
  const t = useT();
  const cloud = useCloud();
  const showToast = useGame((s) => s.showToast);
  const connect = async () => {
    const r = await cloud.connect();
    if (r === 'restored') showToast(t('cloudRestored'));
    else if (r === 'saved') showToast(t('cloudSaved'));
  };
  const time = cloud.lastSync ? new Date(cloud.lastSync).toLocaleString() : null;
  return (
    <Panel title={t('cloudTitle')}>
      {cloud.status === 'web' ? (
        <p className="text-[14px] text-white/75">{t('cloudWebOnly')}</p>
      ) : cloud.status === 'notConfigured' ? (
        <p className="text-[14px] text-white/75">{t('cloudNotReady')}</p>
      ) : cloud.status === 'signedIn' ? (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 text-[14px]">
            <div className="font-black text-emerald-300">
              {t('cloudConnected')}
              {cloud.player ? ` · ${cloud.player}` : ''}
            </div>
            {time && <div className="text-white/65">{t('cloudLast', { time })}</div>}
          </div>
          <GoldButton
            onClick={async () => {
              if (await cloud.push()) showToast(t('cloudSaved'));
            }}
          >
            {t('cloudSaveNow')}
          </GoldButton>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-[14px] text-white/75">{t('cloudHint')}</p>
          <button type="button" className="btn-gold flex items-center justify-center gap-2" onClick={connect} disabled={cloud.status === 'busy'}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 3.5v17l14-8.5z" fill="currentColor" />
            </svg>
            {t('cloudConnect')}
          </button>
          {cloud.status === 'error' && cloud.error && <p className="text-[13px] text-rose-300">{t('cloudError', { e: cloud.error })}</p>}
        </div>
      )}
    </Panel>
  );
}

/** Profile: avatar, name, level, coins, missions with rewards, statistics, cloud save. */
export function ProfileScreen() {
  const t = useT();
  const p = useProfile();
  const st = useStats();
  const [picking, setPicking] = useState(false);
  const lv = levelInfo(p.xp);
  const rate = st.gamesPlayed ? Math.round((st.gamesWon / st.gamesPlayed) * 100) : 0;

  return (
    <ScreenShell title={t('profileTitle')}>
      <Panel>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => setPicking(true)} className="relative shrink-0" aria-label={t('chooseAvatar')}>
            <Avatar n={p.avatar} size={84} />
            <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-amber-400 text-[15px] font-black text-black shadow">✎</span>
          </button>
          <div className="min-w-0 flex-1">
            <input
              value={p.name}
              onChange={(e) => p.setName(e.target.value)}
              placeholder={t('yourName')}
              maxLength={16}
              className="w-full rounded-xl bg-black/30 px-3 py-2 text-[18px] font-black text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-amber-300"
            />
            <div className="mt-2 flex items-center justify-between text-[14px] font-bold">
              <span className="rounded-full bg-amber-400 px-2.5 py-0.5 font-black text-black">{t('level', { n: lv.level })}</span>
              <span className="flex items-center gap-1">
                <Coin size={18} /> {p.coins}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500" style={{ width: `${(lv.into / lv.need) * 100}%` }} />
            </div>
            <div className="mt-0.5 text-right text-[12px] font-bold text-white/60">
              {lv.into}/{lv.need} XP
            </div>
          </div>
        </div>
      </Panel>

      <Panel title={t('missionsTitle')}>
        <div className="flex flex-col gap-2">
          {MISSIONS.map((m) => {
            const tier = p.claimed[m.id];
            const done = tier >= m.targets.length;
            const target = m.targets[Math.min(tier, m.targets.length - 1)];
            const have = Math.min(p.counters[m.id], target);
            const ready = !done && p.counters[m.id] >= target;
            return (
              <div key={m.id} className={['rounded-2xl px-3 py-2.5', ready ? 'bg-amber-300/15 ring-1 ring-amber-300/60' : 'bg-white/[0.06]'].join(' ')}>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 text-[14px] font-extrabold">{t(`m_${m.id}` as Parameters<typeof t>[0], { n: target })}</div>
                  {done ? (
                    <span className="shrink-0 text-[13px] font-black text-emerald-300">✓ {t('done')}</span>
                  ) : ready ? (
                    <button type="button" className="btn-gold shrink-0 !min-h-[38px] !px-3 !text-[14px]" onClick={() => p.claim(m.id)}>
                      {t('claim')}
                    </button>
                  ) : (
                    <span className="flex shrink-0 items-center gap-1 text-[13px] font-black text-white/80">
                      +{m.coins[tier]} <Coin size={15} />
                    </span>
                  )}
                </div>
                {!done && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                      <div className="h-full rounded-full bg-sky-300" style={{ width: `${(have / target) * 100}%` }} />
                    </div>
                    <span className="text-[12px] font-bold tabular-nums text-white/65">
                      {have}/{target}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title={t('stats')}>
        <div className="grid grid-cols-3 gap-2 text-center">
          {(
            [
              [t('gamesPlayed'), st.gamesPlayed],
              [t('gamesWon'), `${st.gamesWon} · ${rate}%`],
              [t('bestStreak'), st.bestStreak],
            ] as [string, string | number][]
          ).map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white/[0.06] px-2 py-2">
              <div className="text-[18px] font-black">{v}</div>
              <div className="text-[11.5px] font-bold text-white/65">{k}</div>
            </div>
          ))}
        </div>
      </Panel>

      <CloudPanel />
      <AvatarPicker open={picking} onClose={() => setPicking(false)} />
    </ScreenShell>
  );
}

/** Shown anywhere when the player reaches a new level. */
export function LevelUpDialog() {
  const t = useT();
  const levelUp = useProfile((s) => s.levelUp);
  const clear = useProfile((s) => s.clearLevelUp);
  return (
    <Modal open={!!levelUp}>
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="font-display text-[32px] leading-tight text-[#d9283b]">{t('levelUpTitle')}</div>
        {levelUp && <div className="text-[16px] font-bold">{t('levelUpText', { n: levelUp.level, c: levelUp.coins })}</div>}
        <GoldButton className="mt-2" onClick={clear}>
          {t('ok')}
        </GoldButton>
      </div>
    </Modal>
  );
}
