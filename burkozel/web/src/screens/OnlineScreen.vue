<script setup lang="ts">
import type { Suit } from '@core/engine/types';
import { onBeforeUnmount, onMounted, watch } from 'vue';
import Coin from '../components/Coin.vue';
import GoldButton from '../components/GoldButton.vue';
import Icon from '../components/Icon.vue';
import SuitIcon from '../components/SuitIcon.vue';
import TableBackground from '../components/TableBackground.vue';
import { useT } from '../composables/useT';
import CreateTab from '../online/CreateTab.vue';
import { shortNum } from '../online/format';
import LockIcon from '../online/LockIcon.vue';
import OnlineNotice from '../online/OnlineNotice.vue';
import OpenTab from '../online/OpenTab.vue';
import PrivateTab from '../online/PrivateTab.vue';
import ProfileTab from '../online/ProfileTab.vue';
import { useGame } from '../stores/game';
import { useOnline, type OnlineTab } from '../stores/online';

/** The online lobby: open and private tables, create a table, the online profile. */
const t = useT();
const game = useGame();
const on = useOnline();

const TABS: { id: OnlineTab; suit: Suit; label: 'tabProfile' | 'tabOpen' | 'tabPrivate' | 'tabCreate' }[] = [
  { id: 'profile', suit: 1, label: 'tabProfile' },
  { id: 'open', suit: 3, label: 'tabOpen' },
  { id: 'private', suit: 0, label: 'tabPrivate' },
  { id: 'create', suit: 2, label: 'tabCreate' },
];
const tabColor = (tab: (typeof TABS)[number]) => (on.tab !== tab.id ? '#b8bec7' : tab.suit === 0 || tab.suit === 1 ? '#1d1f24' : '#e0313b');

onMounted(() => {
  if (on.status === 'off') void on.connect();
});
let poll: ReturnType<typeof setInterval> | undefined;
watch(
  () => on.status,
  (status) => {
    clearInterval(poll);
    if (status === 'ready') poll = setInterval(() => void on.loadRooms(), 15000);
  },
  { immediate: true },
);
onBeforeUnmount(() => clearInterval(poll));
</script>

<template>
  <div class="fixed inset-0 flex flex-col text-white">
    <TableBackground />
    <header class="pt-safe relative z-10 shrink-0 px-3 pb-2">
      <div class="relative flex h-12 items-center justify-center">
        <button type="button" class="btn-ghost absolute left-0" aria-label="back" @click="game.setScreen('home')">
          <Icon name="back" :size="22" />
        </button>
        <h1 class="flex items-center gap-2 text-[21px] font-black tracking-wide drop-shadow">
          <span class="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
          {{ t('onlineTitle') }}
        </h1>
        <span v-if="on.profile" class="absolute right-0 flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1.5 text-[15px] font-black tabular-nums">
          <Coin :size="18" /> {{ shortNum(on.profile.coins) }}
        </span>
      </div>
    </header>
    <main class="relative z-10 min-h-0 flex-1 overflow-y-auto">
      <div class="mx-auto w-full max-w-[560px] px-2">
        <template v-if="on.status === 'ready'">
          <ProfileTab v-if="on.tab === 'profile'" />
          <OpenTab v-else-if="on.tab === 'open'" />
          <PrivateTab v-else-if="on.tab === 'private'" />
          <CreateTab v-else />
        </template>
        <div v-else-if="on.status === 'error'" class="flex flex-col items-center gap-4 px-6 py-16 text-center">
          <p class="text-[16px] font-bold">{{ t('connectError') }}</p>
          <GoldButton @click="on.connect()">{{ t('retry') }}</GoldButton>
        </div>
        <p v-else class="py-16 text-center text-[16px] font-bold text-white/80">{{ t('connecting') }}</p>
      </div>
    </main>
    <nav class="pb-safe relative z-10 shrink-0 bg-[#f4f6f9] text-[#5d6673] shadow-[0_-2px_10px_rgba(0,0,0,0.25)]">
      <div class="mx-auto grid max-w-[560px] grid-cols-4">
        <button v-for="tab in TABS" :key="tab.id" type="button" class="flex flex-col items-center gap-0.5 pb-1.5 pt-2" @click="on.setTab(tab.id)">
          <span class="relative">
            <SuitIcon :suit="tab.suit" :size="30" :color="tabColor(tab)" />
            <span v-if="tab.id === 'private'" class="absolute inset-0 grid place-items-center pt-1 text-white"><LockIcon :size="13" /></span>
            <span v-if="tab.id === 'create'" class="absolute inset-0 grid place-items-center text-[18px] font-black leading-none text-white">+</span>
          </span>
          <span :class="['text-[12.5px] font-bold', on.tab === tab.id ? 'text-[#c8202b]' : '']">{{ t(tab.label) }}</span>
        </button>
      </div>
    </nav>
    <OnlineNotice />
  </div>
</template>
