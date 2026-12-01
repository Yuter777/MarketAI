<script setup lang="ts">
import type { GameState } from '@core/engine/types';
import type { TableLayout } from '@core/ui/geometry';
import { computed } from 'vue';
import CardBack from '../components/CardBack.vue';
import CardFace from '../components/CardFace.vue';
import SuitIcon from '../components/SuitIcon.vue';

/**
 * Deck at the left edge of the table, half off screen, with the trump card lying
 * crosswise under it (face up). With the trump-change rule a face-down card
 * peeks out under the trump card: it is drawn last, turned up, and its suit
 * becomes trump — after that only a suit badge marks the new trump here.
 */
const props = defineProps<{ g: GameState; L: TableLayout; dealing: boolean }>();
const d = computed(() => {
  const { x, y, w } = props.L.deck;
  const g = props.g;
  const count = g.deck.length;
  const finalUnder = g.finalCard >= 0 && g.finalHolder === -1 && !props.dealing;
  return {
    x,
    y,
    w,
    h: w * 1.4,
    count,
    trumpUnder: g.trumpHolder === -1 && count > 0 && !props.dealing,
    finalUnder,
    layers: count > 1 ? Math.min(4, Math.max(0, count - 1 - (finalUnder ? 1 : 0))) : 0,
  };
});
</script>

<template>
  <div class="pointer-events-none absolute z-[6]" style="left: 0; top: 0">
    <!-- the hidden last card, peeking out below the trump card -->
    <div v-if="d.finalUnder" class="absolute" :style="{ left: `${d.x + d.w * 0.62 - d.w / 2}px`, top: `${d.y - d.h / 2 + d.w * 0.42}px` }">
      <div style="transform: rotate(90deg)">
        <CardBack :width="d.w" />
      </div>
    </div>
    <div v-if="d.trumpUnder" class="anim-fade-in absolute" :style="{ left: `${d.x + d.w * 0.55 - d.w / 2}px`, top: `${d.y - d.h / 2}px` }">
      <div style="transform: rotate(90deg)">
        <CardFace :card="g.trumpCard" :width="d.w" />
      </div>
    </div>
    <div v-for="i in d.layers" :key="i" class="absolute" :style="{ left: `${d.x - d.w / 2 + (i - 1) * 1.5}px`, top: `${d.y - d.h / 2 - (i - 1) * 1.5}px` }">
      <CardBack :width="d.w" />
    </div>
    <div
      v-if="d.count > 0"
      class="absolute rounded-full bg-black/55 px-2 text-[13px] font-black leading-6 text-white"
      :style="{ left: '6px', top: `${d.y + d.h / 2 + (d.finalUnder ? 16 : 6)}px` }"
    >
      {{ d.count }}
    </div>
    <!-- the last card went into a player's hand; only its suit (the new trump) is marked here -->
    <div
      v-else
      :key="g.trumpChanged ? 'changed' : 'plain'"
      :class="['absolute grid place-items-center rounded-full bg-white/90 shadow-lg', g.trumpChanged ? 'anim-pop-in ring-2 ring-amber-300' : '']"
      :style="{ left: '8px', top: `${d.y - 22}px`, width: '44px', height: '44px' }"
    >
      <SuitIcon :suit="g.trump" :size="28" />
    </div>
  </div>
</template>
