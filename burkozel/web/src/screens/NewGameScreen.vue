<script setup lang="ts">
import type { AiLevel, Mode } from '@core/engine/types';
import type { TKey } from '@core/i18n/dicts';
import { PENALTY_LIMITS, type PenaltyLimit, type Speed } from '@core/store/settingsData';
import Check from '../components/Check.vue';
import ModeIcon from '../components/ModeIcon.vue';
import ScreenShell from '../components/ScreenShell.vue';
import Segments from '../components/Segments.vue';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';
import { useSettings } from '../stores/settings';

/** "Game vs computer": players, penalty limit, opponents, speed and game-mode tiles, then Start. */
const t = useT();
const s = useSettings();
const game = useGame();

type ModeKey = 'trumpChange' | 'buraWinsRound' | 'redeal';
const MODES: { key: ModeKey; label: TKey }[] = [
  { key: 'trumpChange', label: 'modeTrumpChange' },
  { key: 'buraWinsRound', label: 'modeBuraWins' },
  { key: 'redeal', label: 'modeRedeal' },
];
const PLAYERS: { v: Mode; label: string }[] = [
  { v: '2', label: '2' },
  { v: '3', label: '3' },
  { v: '4', label: '4' },
  { v: '2x2', label: '2×2' },
];
const LIMITS = PENALTY_LIMITS.map((v) => ({ v, label: String(v) }));
</script>

<template>
  <ScreenShell :title="t('newGameTitle')">
    <section class="mb-4">
      <h2 class="mb-2 text-center text-[19px] font-black italic tracking-wide text-white drop-shadow">{{ t('secPlayers') }}</h2>
      <Segments :value="s.mode" :options="PLAYERS" @change="(v: Mode) => s.set('mode', v)" />
    </section>
    <section class="mb-4">
      <h2 class="mb-2 text-center text-[19px] font-black italic tracking-wide text-white drop-shadow">{{ t('secLimit') }}</h2>
      <Segments :value="s.penaltyLimit" :options="LIMITS" @change="(v: PenaltyLimit) => s.set('penaltyLimit', v)" />
    </section>
    <div class="mb-4 grid grid-cols-[1fr_auto] gap-3">
      <div>
        <h2 class="mb-2 text-center text-[19px] font-black italic tracking-wide drop-shadow">{{ t('secLevel') }}</h2>
        <Segments
          :value="s.aiLevel"
          :options="(['easy', 'medium', 'hard'] as const).map((v) => ({ v, label: t(v), small: true }))"
          @change="(v: AiLevel) => s.set('aiLevel', v)"
        />
      </div>
      <div>
        <h2 class="mb-2 text-center text-[19px] font-black italic tracking-wide drop-shadow">{{ t('secSpeed') }}</h2>
        <Segments
          :value="s.speed"
          :options="[
            { v: 'normal' as Speed, label: '▶', aria: t('speedNormal') },
            { v: 'fast' as Speed, label: '▶▶', aria: t('speedFast') },
          ]"
          @change="(v: Speed) => s.set('speed', v)"
        />
      </div>
    </div>
    <section class="mb-4">
      <h2 class="mb-2 text-center text-[19px] font-black italic tracking-wide text-white drop-shadow">{{ t('secModes') }}</h2>
      <div class="grid grid-cols-3 gap-2.5">
        <button
          v-for="m in MODES"
          :key="m.key"
          type="button"
          :aria-pressed="s[m.key]"
          :class="[
            'relative flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl px-1 shadow-md transition-colors',
            s[m.key] ? 'bg-white text-[#1e4f8a]' : 'bg-white/70 text-[#5b7aa3]',
          ]"
          @click="s.set(m.key, !s[m.key])"
        >
          <ModeIcon :mode="m.key" :size="38" :stroke="1.8" />
          <span class="text-center text-[12.5px] font-extrabold leading-tight">{{ t(m.label) }}</span>
          <span v-if="s[m.key]" class="absolute right-1.5 top-1.5"><Check /></span>
        </button>
      </div>
    </section>
    <div class="flex justify-center pb-2 pt-1">
      <button type="button" class="btn-gold btn-gold-big flex min-w-[220px] items-center justify-center gap-2" @click="game.newGame()">
        {{ t('startBtn') }}
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
      </button>
    </div>
  </ScreenShell>
</template>
