<script setup lang="ts">
import type { GameState } from '@core/engine/types';
import { HUMAN } from '@core/ui/game/logic';
import type { TableLayout } from '@core/ui/geometry';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import GoldButton from '../components/GoldButton.vue';
import { SPEED } from '../composables/speed';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';
import NextRoundIn from './NextRoundIn.vue';
import RoundSummary from './RoundSummary.vue';
import TapToContinue from './TapToContinue.vue';
import { GAME_OVER_DELAY_MS } from './timing';

/** Round end: penalty floats, then everyone's points; then "tap the screen" (or the "you are out" choice). */
const props = defineProps<{ g: GameState; L: TableLayout }>();
const t = useT();
const game = useGame();

const ready = ref(false);
const ended = ref(false);
let readyTimer: ReturnType<typeof setTimeout> | undefined;
let endTimer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => props.g.roundResult?.round,
  () => {
    ready.value = false;
    clearTimeout(readyTimer);
    readyTimer = setTimeout(() => (ready.value = true), 2200 * SPEED);
  },
  { immediate: true },
);
watch(
  () => props.g.phase === 'gameOver',
  (over) => {
    clearTimeout(endTimer);
    ended.value = false;
    if (over) endTimer = setTimeout(() => (ended.value = true), GAME_OVER_DELAY_MS * SPEED);
  },
  { immediate: true },
);
onBeforeUnmount(() => {
  clearTimeout(readyTimer);
  clearTimeout(endTimer);
});

const visible = computed(() => !!props.g.roundResult && (props.g.phase === 'roundEnd' || props.g.phase === 'gameOver'));
const over = computed(() => props.g.phase === 'gameOver');
const humanOut = computed(() => props.g.teams[props.g.players[HUMAN].team].out);
const round = computed(() => props.g.roundResult?.round ?? 0);
</script>

<template>
  <template v-if="visible">
    <!-- at the very end the summary shows until the game-over screen takes over -->
    <template v-if="over">
      <RoundSummary v-if="!ended" :key="round" :g="g" :L="L" />
    </template>
    <!-- online the server deals the next round by itself after a short pause -->
    <RoundSummary v-else-if="game.online" :key="`on-${round}`" :g="g" :L="L">
      <template v-if="ready">
        <div v-if="humanOut" class="pointer-events-auto flex flex-col items-center gap-2">
          <div class="text-center text-[16px] font-black text-rose-200">{{ t('youOut') }}</div>
          <GoldButton @click="game.leaveOnline()">{{ t('backToLobby') }}</GoldButton>
        </div>
        <NextRoundIn v-else :until="game.online.deadlineAt" />
      </template>
    </RoundSummary>
    <RoundSummary v-else-if="!g.active[HUMAN]" :key="`watch-${round}`" :g="g" :L="L" />
    <template v-else>
      <TapToContinue v-if="ready && !humanOut" :L="L" silent />
      <RoundSummary :key="`me-${round}`" :g="g" :L="L">
        <template v-if="ready">
          <div v-if="humanOut" class="pointer-events-auto flex flex-col items-center gap-2">
            <div class="text-center text-[16px] font-black text-rose-200">{{ t('youOut') }}</div>
            <div class="flex flex-wrap justify-center gap-2">
              <GoldButton @click="game.play({ type: 'nextRound' })">{{ t('watch') }}</GoldButton>
              <GoldButton @click="game.newGame()">{{ t('playAgain') }}</GoldButton>
              <button type="button" class="px-3 text-white/70 underline" @click="game.leaveToMenu()">{{ t('menu') }}</button>
            </div>
          </div>
          <div v-else class="anim-pulse-text text-center text-[17px] font-black text-white/70">{{ t('tapToStart') }}</div>
        </template>
      </RoundSummary>
    </template>
  </template>
</template>
