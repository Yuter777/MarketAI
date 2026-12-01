<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import Check from '../components/Check.vue';
import Coin from '../components/Coin.vue';
import ModeIcon from '../components/ModeIcon.vue';
import Segments from '../components/Segments.vue';
import { useT } from '../composables/useT';
import { STAKES, useOnline, type CreateOptions, type OnlineMode } from '../stores/online';
import { useSettings } from '../stores/settings';
import { longNum, shortNum } from './format';

/** Make a table: bet (free coins), players, penalty limit, game modes, optional password. */
const t = useT();
const on = useOnline();
const st = useSettings();
const affordable = computed(() => STAKES.filter((v) => v <= (on.profile?.coins ?? 0)));
const o = reactive<CreateOptions>({
  stake: Math.min(100, affordable.value[affordable.value.length - 1] ?? 0),
  mode: st.mode,
  penaltyLimit: st.penaltyLimit,
  trumpChange: st.trumpChange,
  buraWins: st.buraWinsRound,
  redeal: st.redeal,
  password: '',
});
const withPw = ref(false);
const idx = computed(() => Math.max(0, affordable.value.indexOf(o.stake)));
const PLAYERS: { v: OnlineMode; label: string }[] = [
  { v: '2', label: '2' },
  { v: '3', label: '3' },
  { v: '4', label: '4' },
  { v: '2x2', label: '2×2' },
];
const LIMITS: { v: 12 | 24; label: string }[] = [
  { v: 12, label: '12' },
  { v: 24, label: '24' },
];
const TOGGLES = [
  { key: 'trumpChange', icon: 'trumpChange', label: 'modeTrumpChange' },
  { key: 'buraWins', icon: 'buraWinsRound', label: 'modeBuraWins' },
  { key: 'redeal', icon: 'redeal', label: 'modeRedeal' },
] as const;
const setStake = (e: Event) => {
  o.stake = affordable.value[Number((e.target as HTMLInputElement).value)] ?? 0;
};
const create = () => on.createRoom({ ...o, password: withPw.value ? o.password.trim() : '' });
</script>

<template>
  <div class="px-1">
    <section class="mb-4">
      <h2 class="mb-2 text-center text-[18px] font-black italic tracking-wide text-white drop-shadow">{{ t('stake') }}</h2>
      <div class="rounded-2xl bg-black/20 px-4 py-3">
        <div class="mb-2 flex items-center justify-center gap-2 text-[28px] font-black tabular-nums">
          {{ o.stake > 0 ? longNum(o.stake) : t('freeStake') }} <Coin v-if="o.stake > 0" :size="24" />
        </div>
        <input type="range" class="stake-range w-full" min="0" :max="Math.max(0, affordable.length - 1)" step="1" :value="idx" @input="setStake" />
        <div class="mt-1 flex justify-between text-[12px] font-bold text-white/60">
          <span>{{ t('freeStake') }}</span>
          <span>{{ shortNum(affordable[affordable.length - 1] ?? 0) }}</span>
        </div>
      </div>
    </section>
    <section class="mb-4">
      <h2 class="mb-2 text-center text-[18px] font-black italic tracking-wide text-white drop-shadow">{{ t('secPlayers') }}</h2>
      <Segments :value="o.mode" :options="PLAYERS" @change="(v: OnlineMode) => (o.mode = v)" />
    </section>
    <section class="mb-4">
      <h2 class="mb-2 text-center text-[18px] font-black italic tracking-wide text-white drop-shadow">{{ t('secLimit') }}</h2>
      <Segments :value="o.penaltyLimit" :options="LIMITS" @change="(v: 12 | 24) => (o.penaltyLimit = v)" />
    </section>
    <section class="mb-4">
      <h2 class="mb-2 text-center text-[18px] font-black italic tracking-wide text-white drop-shadow">{{ t('secModes') }}</h2>
      <div class="grid grid-cols-3 gap-2.5">
        <button
          v-for="m in TOGGLES"
          :key="m.key"
          type="button"
          :aria-pressed="o[m.key]"
          :class="['relative flex aspect-[1.15] flex-col items-center justify-center gap-1 rounded-2xl px-1 shadow-md', o[m.key] ? 'bg-white text-[#1e4f8a]' : 'bg-white/70 text-[#5b7aa3]']"
          @click="o[m.key] = !o[m.key]"
        >
          <ModeIcon :mode="m.icon" :size="32" />
          <span class="text-center text-[12px] font-extrabold leading-tight">{{ t(m.label) }}</span>
          <span v-if="o[m.key]" class="absolute right-1.5 top-1.5"><Check /></span>
        </button>
      </div>
    </section>
    <div class="mb-3 flex items-center gap-3 rounded-2xl bg-black/20 px-3 py-2.5">
      <button type="button" :aria-pressed="withPw" class="flex items-center gap-2 text-[16px] font-extrabold" @click="withPw = !withPw">
        <span class="grid h-7 w-7 place-items-center rounded-lg border-2 border-white/80"><Check v-if="withPw" /></span>
        {{ t('passwordOpt') }}
      </button>
      <input
        v-if="withPw"
        v-model="o.password"
        class="min-w-0 flex-1 rounded-xl bg-white px-3 py-2 text-[16px] font-bold text-[#1d3557] outline-none"
        maxlength="20"
        :placeholder="t('passwordPh')"
      />
    </div>
    <div class="flex justify-center pb-3">
      <button type="button" :disabled="on.busy || (withPw && !o.password.trim())" class="btn-gold btn-gold-big min-w-[220px] disabled:opacity-60" @click="create">
        {{ t('createBtn') }}
      </button>
    </div>
  </div>
</template>
