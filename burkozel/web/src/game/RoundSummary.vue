<script setup lang="ts">
import type { GameState } from '@core/engine/types';
import { HUMAN } from '@core/ui/game/logic';
import type { TableLayout } from '@core/ui/geometry';
import { teamName } from '@core/ui/names';
import { computed } from 'vue';
import Icon from '../components/Icon.vue';
import SeatAvatar from '../components/SeatAvatar.vue';
import { SPEED } from '../composables/speed';
import { useT } from '../composables/useT';
import { useSettings } from '../stores/settings';
import CountUp from './CountUp.vue';

/**
 * End of a round: everyone's card points (counting up, with a bar out of 120),
 * tricks taken, the penalty they got and their running total. The slot holds the footer.
 */
const props = defineProps<{ g: GameState; L: TableLayout }>();
const t = useT();
const settings = useSettings();

const rows = computed(() => {
  const g = props.g;
  const r = g.roundResult;
  if (!r) return [];
  return r.activeTeams
    .map((team) => {
      const members = g.teams[team].members;
      return {
        team,
        seat: members[0],
        name: teamName(g, team, settings.lang),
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
});
const width = computed(() => Math.min(props.L.w - 24, 420));
const avatar = computed(() => Math.round(Math.min(40, props.L.w * 0.1)));
const barColor = (penalty: number) => (penalty === 0 ? 'bg-amber-300' : penalty <= 2 ? 'bg-sky-300' : penalty <= 4 ? 'bg-orange-300' : 'bg-rose-400');
</script>

<template>
  <div
    v-if="g.roundResult"
    class="anim-rise-in pointer-events-none absolute z-[85] rounded-3xl bg-[#0d1f33]/[0.92] p-3 text-white shadow-2xl ring-1 ring-white/10"
    :style="{
      left: `${(L.w - width) / 2}px`,
      top: `${Math.max(L.top + 60, L.trick.y - 10)}px`,
      width: `${width}px`,
      animationDelay: `${0.9 * SPEED}s`,
    }"
  >
    <div class="mb-2 flex items-center justify-between px-1">
      <div class="text-[17px] font-black">{{ t('roundTitle', { n: g.roundResult.round }) }}</div>
      <div v-if="g.roundResult.multiplier > 1" class="rounded-full bg-amber-400 px-2 text-[13px] font-black text-black">×{{ g.roundResult.multiplier }}</div>
    </div>
    <div class="flex flex-col gap-1.5">
      <div
        v-for="(row, i) in rows"
        :key="row.team"
        :class="[
          'anim-slide-in flex items-center gap-2.5 rounded-2xl px-2 py-1.5',
          row.winner ? 'bg-amber-300/15 ring-1 ring-amber-300/60' : 'bg-white/[0.06]',
          row.mine ? 'outline outline-1 outline-sky-300/50' : '',
        ]"
        :style="{ animationDelay: `${(1.0 + i * 0.12) * SPEED}s` }"
      >
        <div class="relative shrink-0">
          <SeatAvatar :seat="row.seat" :size="avatar" :dim="row.out" />
          <div v-if="row.winner" class="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-amber-400 text-black shadow">
            <Icon name="trophy" :size="13" />
          </div>
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-baseline justify-between gap-2">
            <span class="truncate text-[15px] font-extrabold">{{ row.name }}</span>
            <span class="shrink-0 text-[22px] font-black tabular-nums leading-none text-white">
              <CountUp :value="row.points" :delay="1.15 + i * 0.12" />
              <span class="ml-0.5 text-[11px] font-bold text-white/55">{{ t('pts') }}</span>
            </span>
          </div>
          <div class="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              :class="['h-full origin-left rounded-full', barColor(row.penalty)]"
              :style="{
                width: `${Math.min(100, (row.points / 120) * 100)}%`,
                animation: `bar-grow ${0.9 * SPEED}s ease-out ${(1.15 + i * 0.12) * SPEED}s both`,
              }"
            />
          </div>
          <div class="mt-0.5 flex items-center justify-between text-[12px] font-bold text-white/60">
            <span>{{ t('tricksN', { n: row.tricks }) }}</span>
            <span class="flex items-center gap-1.5">
              <span v-if="row.out" class="rounded bg-rose-600/90 px-1.5 text-[11px] font-black uppercase text-white">{{ t('out') }}</span>
              <span :class="row.penalty > 0 ? 'text-rose-300' : 'text-emerald-300'">{{ row.penalty > 0 ? `+${row.penalty}` : '0' }}</span>
              <span class="text-white/45">·</span>
              <span :class="row.total >= g.settings.penaltyLimit ? 'text-rose-300' : 'text-white/75'">{{ row.total }}/{{ g.settings.penaltyLimit }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
    <div v-if="$slots.default" class="pointer-events-auto mt-3">
      <slot />
    </div>
  </div>
</template>
