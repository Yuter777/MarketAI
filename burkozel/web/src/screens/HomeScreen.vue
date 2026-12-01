<script setup lang="ts">
import { makeCard } from '@core/engine/deck';
import { claimableCount, levelInfo } from '@core/store/profileData';
import type { IconName } from '@core/ui/iconPaths';
import { computed } from 'vue';
import Avatar from '../components/Avatar.vue';
import CardFace from '../components/CardFace.vue';
import Coin from '../components/Coin.vue';
import ComputerIcon from '../components/ComputerIcon.vue';
import Icon from '../components/Icon.vue';
import PeopleOnlineIcon from '../components/PeopleOnlineIcon.vue';
import TableBackground from '../components/TableBackground.vue';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';
import { useProfile } from '../stores/profile';

/** Main menu: profile chip, logo, CONTINUE, VS COMPUTER / ONLINE and shortcuts. */
const t = useT();
const game = useGame();
const p = useProfile();
const canResume = game.hasSave();
const lv = computed(() => levelInfo(p.xp));
const LOGO = [makeCard(3, 8), makeCard(0, 8), makeCard(2, 8), makeCard(1, 8)];
const short = Math.min(window.innerWidth, window.innerHeight * 0.75);
const cw = Math.round(Math.max(56, Math.min(110, short * 0.2)));

const shortcuts = computed<{ icon: IconName; label: string; go: () => void; badge?: number }[]>(() => [
  { icon: 'partner', label: t('profileTitle'), go: () => game.setScreen('profile') },
  { icon: 'trophy', label: t('menuMissions'), go: () => game.setScreen('profile'), badge: claimableCount(p) },
  { icon: 'gear', label: t('settingsTitle'), go: () => game.setScreen('settings') },
  { icon: 'book', label: t('menuRules'), go: () => game.setScreen('rules') },
]);
</script>

<template>
  <div class="fixed inset-0 overflow-hidden text-white">
    <TableBackground />
    <div class="pt-safe pb-safe relative mx-auto flex h-full max-w-[520px] flex-col px-4">
      <!-- profile + coins -->
      <div class="flex items-center justify-between gap-2 pt-1">
        <button type="button" class="flex min-w-0 items-center gap-2.5 rounded-full bg-black/25 py-1 pl-1 pr-3" @click="game.setScreen('profile')">
          <Avatar :n="p.avatar" :size="42" />
          <div class="min-w-0 text-left leading-tight">
            <div class="truncate text-[15px] font-black">{{ p.name || t('you') }}</div>
            <div class="flex items-center gap-1.5 text-[12px] font-bold text-white/75">
              <span>{{ t('level', { n: lv.level }) }}</span>
              <span class="h-1.5 w-14 overflow-hidden rounded-full bg-white/20">
                <span class="block h-full rounded-full bg-amber-300" :style="{ width: `${(lv.into / lv.need) * 100}%` }" />
              </span>
            </div>
          </div>
        </button>
        <div class="flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-2 text-[15px] font-black"><Coin :size="20" /> {{ p.coins }}</div>
      </div>

      <!-- logo -->
      <div class="flex flex-1 flex-col items-center justify-center">
        <div class="relative" :style="{ width: `${cw * 2.6}px`, height: `${cw * 1.7}px` }">
          <div
            v-for="(c, i) in LOGO"
            :key="c"
            class="anim-logo-fan absolute bottom-0"
            :style="{ left: `${cw * 0.8}px`, transformOrigin: '50% 110%', '--rot': `${(i - 1.5) * 15}deg`, animationDelay: `${0.1 + i * 0.08}s` }"
          >
            <CardFace :card="c" :width="cw" />
          </div>
        </div>
        <h1 class="mt-2 text-[56px] font-black leading-none tracking-tight drop-shadow-lg">{{ t('appName') }}</h1>
        <p class="mt-1 text-[15px] font-semibold text-white/75">{{ t('tagline') }}</p>
      </div>

      <!-- buttons -->
      <div class="mx-auto flex w-full max-w-[360px] flex-col gap-3 pb-4">
        <button
          v-if="canResume"
          type="button"
          class="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[14px] bg-black/30 px-3 text-[16px] font-black ring-2 ring-[#f5e04a]/80"
          @click="game.resume()"
        >
          <Icon name="play" :size="16" />
          {{ t('continue') }}
          <span class="text-[13px] font-bold text-white/65">· {{ t('continueSub') }}</span>
        </button>
        <button type="button" data-testid="play-offline" class="btn-gold flex w-full items-center gap-3 !px-3 py-2.5 text-left" @click="game.setScreen('newGame')">
          <span class="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-black/15"><ComputerIcon :size="28" /></span>
          <span class="min-w-0 flex-1">
            <span class="block text-[21px] font-black leading-tight">{{ t('modeOfflineTitle') }}</span>
            <span class="block text-[13px] font-bold leading-snug opacity-80">{{ t('modeOfflineSub') }}</span>
          </span>
        </button>
        <button type="button" data-testid="play-online" class="btn-online flex w-full items-center gap-3 !px-3 py-2.5 text-left" @click="game.setScreen('online')">
          <span class="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-black/15"><PeopleOnlineIcon :size="30" /></span>
          <span class="min-w-0 flex-1">
            <span class="block text-[21px] font-black leading-tight">{{ t('modeOnlineTitle') }}</span>
            <span class="block text-[13px] font-bold leading-snug opacity-80">{{ t('modeOnlineSub') }}</span>
          </span>
          <span class="mr-1 h-3 w-3 shrink-0 animate-pulse rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)]" />
        </button>
      </div>

      <!-- shortcuts -->
      <div class="grid grid-cols-4 gap-2 pb-2">
        <button
          v-for="s in shortcuts"
          :key="s.label"
          type="button"
          class="relative flex flex-col items-center gap-1 rounded-2xl bg-black/20 py-2.5 text-[12px] font-bold text-white/85"
          @click="s.go"
        >
          <Icon :name="s.icon" :size="24" />
          <span class="truncate px-1">{{ s.label }}</span>
          <span v-if="s.badge" class="absolute right-2 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-black">{{ s.badge }}</span>
        </button>
      </div>
    </div>
    <div v-if="game.toast" class="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center">
      <div class="rounded-full bg-black/75 px-4 py-2 text-[14px] font-bold text-white shadow-lg">{{ game.toast.text }}</div>
    </div>
  </div>
</template>
