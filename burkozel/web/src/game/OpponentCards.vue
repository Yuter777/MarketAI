<script setup lang="ts">
import type { SeatGeom } from '@core/ui/geometry';
import { computed } from 'vue';
import CardBack from '../components/CardBack.vue';

/**
 * Opponent cards, held like a hand: an open fan above the avatar for seats at the
 * top, and a fan coming in from the screen edge for the side seats.
 */
const props = defineProps<{ geom: SeatGeom; count: number; w: number; screenW: number }>();
const cards = computed(() => {
  const { geom, count, w, screenW } = props;
  const h = w * 1.4;
  if (geom.pos === 'left' || geom.pos === 'right') {
    // The hand is held just off the edge: cards fan out around a point at the edge.
    const dir = geom.pos === 'left' ? 1 : -1;
    const pivotX = geom.pos === 'left' ? -h * 0.18 : screenW + h * 0.18;
    const spread = count > 1 ? Math.min(14, 46 / (count - 1)) : 0;
    return Array.from({ length: count }, (_, i) => ({
      left: pivotX - w / 2,
      top: geom.cards.y - h,
      rot: dir * 90 + (i - (count - 1) / 2) * spread * dir,
    }));
  }
  const step = w * 0.5;
  const total = w + step * (count - 1);
  return Array.from({ length: count }, (_, i) => ({
    left: geom.cards.x - total / 2 + i * step,
    top: geom.cards.y - w * 0.7,
    rot: (i - (count - 1) / 2) * 8,
  }));
});
</script>

<template>
  <div
    v-for="(c, i) in cards"
    :key="i"
    class="anim-fade-in pointer-events-none absolute"
    :style="{ left: `${c.left}px`, top: `${c.top}px`, transformOrigin: '50% 100%', transform: `rotate(${c.rot}deg)`, transition: 'transform 0.3s ease-out' }"
  >
    <CardBack :width="w" />
  </div>
</template>
