<script setup lang="ts">
import { seatsFrom } from '@core/engine/game';
import type { GameState } from '@core/engine/types';
import { HUMAN } from '@core/ui/game/logic';
import type { Pt, TableLayout } from '@core/ui/geometry';
import { onBeforeUnmount, onMounted } from 'vue';
import CardBack from '../components/CardBack.vue';
import CardFace from '../components/CardFace.vue';
import { SPEED } from '../composables/speed';

/** Cards fly from the deck to every player (80 ms apart), then the trump card turns over. */
const props = defineProps<{ g: GameState; L: TableLayout }>();
const emit = defineEmits<{ done: [] }>();

// Fixed for this deal (the component is re-created for every deal).
const L = props.L;
const deckAt: Pt = { x: L.deck.x, y: L.deck.y };
const w = L.deck.w;
const order = seatsFrom(props.g, props.g.roundStarter);
const target = (seat: number): Pt => {
  if (seat === HUMAN) return { x: L.w / 2, y: L.handTop + L.handCard * 0.6 };
  const c = L.seats[seat].cards;
  return { x: Math.min(L.w - 24, Math.max(24, c.x)), y: c.y };
};
const step = 0.08 * SPEED;
const fly = 0.25 * SPEED;
const flights: { i: number; dx: number; dy: number }[] = [];
for (let r = 0; r < 4; r++)
  for (const s of order) {
    const to = target(s);
    flights.push({ i: flights.length, dx: to.x - deckAt.x, dy: to.y - deckAt.y });
  }
const flipAt = flights.length * step + fly;
const turn = 0.4 * SPEED;

let timer: ReturnType<typeof setTimeout> | undefined;
onMounted(() => {
  timer = setTimeout(() => emit('done'), (flipAt + 0.55 * SPEED) * 1000);
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="pointer-events-none absolute inset-0 z-[70]">
    <!-- a plain CSS animation: the GPU flies these cards even while the page is busy -->
    <div
      v-for="f in flights"
      :key="f.i"
      class="absolute"
      :style="{
        left: `${deckAt.x - w / 2}px`,
        top: `${deckAt.y - w * 0.7}px`,
        '--dx': `${f.dx}px`,
        '--dy': `${f.dy}px`,
        animation: `deal-fly ${fly}s ease-out ${f.i * step}s both`,
      }"
    >
      <CardBack :width="w" />
    </div>
    <!-- the trump card turning over -->
    <div
      class="absolute"
      :style="{
        left: `${deckAt.x - w / 2}px`,
        top: `${deckAt.y - w * 0.7}px`,
        perspective: '600px',
        '--slide': `${w * 0.5}px`,
        animation: `deal-trump-show 0.05s linear ${flipAt - 0.05}s both, deal-trump-slide ${turn}s ease-out ${flipAt}s both`,
      }"
    >
      <div
        :style="{
          transformStyle: 'preserve-3d',
          position: 'relative',
          width: `${w}px`,
          height: `${w * 1.4}px`,
          animation: `deal-trump-flip ${turn}s ease-out ${flipAt}s both`,
        }"
      >
        <div style="backface-visibility: hidden; position: absolute; inset: 0">
          <CardBack :width="w" />
        </div>
        <div style="backface-visibility: hidden; position: absolute; inset: 0; transform: rotateY(180deg)">
          <CardFace :card="g.trumpCard" :width="w" />
        </div>
      </div>
    </div>
  </div>
</template>
