<script setup lang="ts">
import type { GameState } from '@core/engine/types';
import type { TableLayout } from '@core/ui/geometry';
import { seatName } from '@core/ui/names';
import { computed } from 'vue';
import SeatAvatar from '../components/SeatAvatar.vue';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';
import { useSettings } from '../stores/settings';
import OpponentCards from './OpponentCards.vue';
import PenaltyNumber from './PenaltyNumber.vue';
import TrickPile from './TrickPile.vue';

/** Another player at the table: cards held, taken tricks, avatar, name, penalty and speech bubble. */
const props = defineProps<{ g: GameState; L: TableLayout; seat: number; thinking: boolean; hideCards: boolean }>();
const t = useT();
const game = useGame();
const settings = useSettings();
const geom = computed(() => props.L.seats[props.seat]);
const team = computed(() => props.g.players[props.seat].team);
const out = computed(() => props.g.teams[team.value].out);
const partner = computed(() => props.g.settings.mode === '2x2' && team.value === props.g.players[0].team);
const bubble = computed(() => game.bubbles[props.seat]);
const bubbleStyle = computed(() => {
  const b = geom.value.bubble;
  return b.side === 'right'
    ? { left: `${b.x}px`, top: `${b.y}px`, maxWidth: `${b.maxW}px` }
    : { right: `${props.L.w - b.x}px`, top: `${b.y}px`, maxWidth: `${b.maxW}px` };
});
</script>

<template>
  <template v-if="geom">
    <OpponentCards v-if="!hideCards" :geom="geom" :count="g.hands[seat].length" :w="L.oppCard" :screen-w="L.w" />
    <TrickPile :count="g.tricksWon[seat]" :x="geom.pile.x" :y="geom.pile.y" :w="L.oppCard * 0.8" />
    <div
      class="pointer-events-none absolute"
      :style="{ left: `${geom.avatar.x - L.avatar / 2}px`, top: `${geom.avatar.y - L.avatar / 2}px`, width: `${L.avatar}px`, height: `${L.avatar}px` }"
    >
      <div :class="thinking ? 'seat-thinking' : ''" :style="{ width: `${L.avatar}px`, height: `${L.avatar}px` }">
        <SeatAvatar :seat="seat" :size="L.avatar" :ring="partner ? 'partner' : 'gold'" :dim="out" />
      </div>
      <div class="absolute left-1/2 top-full mt-0.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-2 text-[12px] font-bold leading-5 text-white/90">
        {{ seatName(seat, settings.lang) }}
      </div>
      <div v-if="out" class="absolute inset-0 grid place-items-center">
        <span class="rotate-[-12deg] rounded bg-rose-600/90 px-1.5 text-[12px] font-black uppercase text-white">{{ t('out') }}</span>
      </div>
    </div>
    <PenaltyNumber :value="g.teams[team].penalty" :x="geom.penalty.x" :y="geom.penalty.y" :size="Math.round(L.avatar * 0.6)" />
    <Transition name="bubble">
      <div
        v-if="bubble"
        :key="bubble.id"
        class="pointer-events-none absolute z-[60] rounded-xl bg-black/75 px-2.5 py-1.5 text-[13px] font-bold leading-tight text-white shadow-lg"
        :style="bubbleStyle"
      >
        {{ bubble.text }}
      </div>
    </Transition>
  </template>
</template>
