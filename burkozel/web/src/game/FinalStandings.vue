<script setup lang="ts">
import type { GameState } from '@core/engine/types';
import { HUMAN } from '@core/ui/game/logic';
import { teamName } from '@core/ui/names';
import { computed } from 'vue';
import Icon from '../components/Icon.vue';
import SeatAvatar from '../components/SeatAvatar.vue';
import { useT } from '../composables/useT';
import { useSettings } from '../stores/settings';

/** Final table at the end of the game: places by penalty total, rounds won, who is out. */
const props = defineProps<{ g: GameState; width: number }>();
const t = useT();
const settings = useSettings();
const rows = computed(() =>
  props.g.teams
    .map((team, i) => ({
      team: i,
      seat: team.members[0],
      name: teamName(props.g, i, settings.lang),
      total: team.penalty,
      out: team.out,
      won: props.g.history.filter((h) => h.winners.includes(i)).length,
      mine: team.members.includes(HUMAN),
    }))
    .sort((a, b) => Number(a.out) - Number(b.out) || a.total - b.total),
);
</script>

<template>
  <div class="rounded-3xl bg-[#0d1f33]/80 p-3 text-left shadow-2xl ring-1 ring-white/10" :style="{ width: `${width}px` }">
    <div class="mb-2 px-1 text-[15px] font-black text-white/85">{{ t('finalStandings') }}</div>
    <div class="flex flex-col gap-1.5">
      <div
        v-for="(row, i) in rows"
        :key="row.team"
        :class="[
          'anim-up-in flex items-center gap-2.5 rounded-2xl px-2 py-1.5',
          i === 0 ? 'bg-amber-300/15 ring-1 ring-amber-300/60' : 'bg-white/[0.06]',
          row.mine ? 'outline outline-1 outline-sky-300/50' : '',
        ]"
        :style="{ animationDelay: `${0.4 + i * 0.12}s` }"
      >
        <div class="w-5 text-center text-[16px] font-black text-white/70">{{ i + 1 }}</div>
        <SeatAvatar :seat="row.seat" :size="34" :dim="row.out" />
        <div class="min-w-0 flex-1">
          <div class="truncate text-[15px] font-extrabold text-white">{{ row.name }}</div>
          <div class="flex items-center gap-1 text-[12px] font-bold text-white/60">
            <Icon name="trophy" :size="12" /> {{ t('roundsWonN', { n: row.won }) }}
          </div>
        </div>
        <div class="text-right">
          <div :class="['text-[18px] font-black tabular-nums', row.out ? 'text-rose-300' : 'text-white']">{{ row.total }}/{{ g.settings.penaltyLimit }}</div>
          <div v-if="row.out" class="text-[11px] font-black uppercase text-rose-300">{{ t('out') }}</div>
        </div>
      </div>
    </div>
  </div>
</template>
