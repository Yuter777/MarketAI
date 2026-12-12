<script setup lang="ts">
import type { TKey } from '@core/i18n/dicts';
import { AVATAR_COUNT, MISSIONS, avatarUnlockLevel, levelInfo } from '@core/store/profileData';
import { computed, ref } from 'vue';
import Avatar from '../components/Avatar.vue';
import Coin from '../components/Coin.vue';
import GoldButton from '../components/GoldButton.vue';
import Modal from '../components/Modal.vue';
import ScreenShell from '../components/ScreenShell.vue';
import { useT } from '../composables/useT';
import { useProfile } from '../stores/profile';
import { useStats } from '../stores/stats';

/** Profile: avatar, name, level, coins, missions with rewards, statistics. */
const t = useT();
const p = useProfile();
const st = useStats();
const picking = ref(false);
const lv = computed(() => levelInfo(p.xp));
const rate = computed(() => (st.gamesPlayed ? Math.round((st.gamesWon / st.gamesPlayed) * 100) : 0));
const missions = computed(() =>
  MISSIONS.map((m) => {
    const tier = p.claimed[m.id];
    const done = tier >= m.targets.length;
    const target = m.targets[Math.min(tier, m.targets.length - 1)];
    return { m, tier, done, target, have: Math.min(p.counters[m.id], target), ready: !done && p.counters[m.id] >= target };
  }),
);
const avatars = Array.from({ length: AVATAR_COUNT }, (_, i) => i + 1);
const pick = (n: number) => {
  p.setAvatar(n);
  picking.value = false;
};
</script>

<template>
  <ScreenShell :title="t('profileTitle')">
    <section class="mb-3 rounded-3xl bg-black/30 p-3.5 shadow-xl ring-1 ring-white/10">
      <div class="flex items-center gap-4">
        <button type="button" class="relative shrink-0" :aria-label="t('chooseAvatar')" @click="picking = true">
          <Avatar :n="p.avatar" :size="84" />
          <span class="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-amber-400 text-[15px] font-black text-black shadow">✎</span>
        </button>
        <div class="min-w-0 flex-1">
          <input
            :value="p.name"
            :placeholder="t('yourName')"
            maxlength="16"
            class="w-full rounded-xl bg-black/30 px-3 py-2 text-[18px] font-black text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-amber-300"
            @input="p.setName(($event.target as HTMLInputElement).value)"
          />
          <div class="mt-2 flex items-center justify-between text-[14px] font-bold">
            <span class="rounded-full bg-amber-400 px-2.5 py-0.5 font-black text-black">{{ t('level', { n: lv.level }) }}</span>
            <span class="flex items-center gap-1"><Coin :size="18" /> {{ p.coins }}</span>
          </div>
          <div class="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
            <div class="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500" :style="{ width: `${(lv.into / lv.need) * 100}%` }" />
          </div>
          <div class="mt-0.5 text-right text-[12px] font-bold text-white/60">{{ lv.into }}/{{ lv.need }} XP</div>
        </div>
      </div>
    </section>

    <section class="mb-3 rounded-3xl bg-black/30 p-3.5 shadow-xl ring-1 ring-white/10">
      <h2 class="mb-2 text-[16px] font-black text-[#f5e04a]">{{ t('missionsTitle') }}</h2>
      <div class="flex flex-col gap-2">
        <div v-for="x in missions" :key="x.m.id" :class="['rounded-2xl px-3 py-2.5', x.ready ? 'bg-amber-300/15 ring-1 ring-amber-300/60' : 'bg-white/[0.06]']">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0 text-[14px] font-extrabold">{{ t(`m_${x.m.id}` as TKey, { n: x.target }) }}</div>
            <span v-if="x.done" class="shrink-0 text-[13px] font-black text-emerald-300">✓ {{ t('done') }}</span>
            <button v-else-if="x.ready" type="button" class="btn-gold shrink-0 !min-h-[38px] !px-3 !text-[14px]" @click="p.claim(x.m.id)">{{ t('claim') }}</button>
            <span v-else class="flex shrink-0 items-center gap-1 text-[13px] font-black text-white/80">+{{ x.m.coins[x.tier] }} <Coin :size="15" /></span>
          </div>
          <div v-if="!x.done" class="mt-1.5 flex items-center gap-2">
            <div class="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
              <div class="h-full rounded-full bg-sky-300" :style="{ width: `${(x.have / x.target) * 100}%` }" />
            </div>
            <span class="text-[12px] font-bold tabular-nums text-white/65">{{ x.have }}/{{ x.target }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="mb-3 rounded-3xl bg-black/30 p-3.5 shadow-xl ring-1 ring-white/10">
      <h2 class="mb-2 text-[16px] font-black text-[#f5e04a]">{{ t('stats') }}</h2>
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-xl bg-white/[0.06] px-2 py-2">
          <div class="text-[18px] font-black">{{ st.gamesPlayed }}</div>
          <div class="text-[11.5px] font-bold text-white/65">{{ t('gamesPlayed') }}</div>
        </div>
        <div class="rounded-xl bg-white/[0.06] px-2 py-2">
          <div class="text-[18px] font-black">{{ st.gamesWon }} · {{ rate }}%</div>
          <div class="text-[11.5px] font-bold text-white/65">{{ t('gamesWon') }}</div>
        </div>
        <div class="rounded-xl bg-white/[0.06] px-2 py-2">
          <div class="text-[18px] font-black">{{ st.bestStreak }}</div>
          <div class="text-[11.5px] font-bold text-white/65">{{ t('bestStreak') }}</div>
        </div>
      </div>
    </section>

    <Modal :open="picking">
      <div class="mb-3 text-center text-lg font-black">{{ t('chooseAvatar') }}</div>
      <div class="grid max-h-[60vh] grid-cols-4 gap-3 overflow-y-auto p-1">
        <button
          v-for="n in avatars"
          :key="n"
          type="button"
          :disabled="avatarUnlockLevel(n) > lv.level"
          class="relative grid place-items-center"
          @click="pick(n)"
        >
          <Avatar :n="n" :size="60" :ring="p.avatar === n ? 'gold' : 'none'" :dim="avatarUnlockLevel(n) > lv.level" />
          <span v-if="avatarUnlockLevel(n) > lv.level" class="absolute bottom-0 rounded-full bg-black/80 px-1.5 text-[10px] font-black">
            {{ t('lockedLevel', { n: avatarUnlockLevel(n) }) }}
          </span>
        </button>
      </div>
      <div class="mt-3 flex justify-center">
        <GoldButton @click="picking = false">{{ t('close') }}</GoldButton>
      </div>
    </Modal>
  </ScreenShell>
</template>
