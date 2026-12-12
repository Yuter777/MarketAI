<script setup lang="ts">
import type { GameState } from '@core/engine/types';
import { launchOf } from '@core/ui/game/launch';
import { HUMAN, bestFrame, trickColumns } from '@core/ui/game/logic';
import { trickGrid, type Pt, type TableLayout } from '@core/ui/geometry';
import { computed, watchEffect } from 'vue';
import CardBack from '../components/CardBack.vue';
import CardFace from '../components/CardFace.vue';

/**
 * Cards on the table: the lead in 1–4 columns, each beating set slides onto its
 * column a little lower and to the right, thrown cards lie face down on top at a
 * slight angle. The set currently winning gets a yellow (or green, when beaten
 * with trumps) frame. Collected cards fly to the winner's pile.
 *
 * Flights are Web Animations of one `transform`, so the GPU runs them.
 */
const props = defineProps<{ g: GameState; L: TableLayout }>();

/** Small deterministic "random" tilt for thrown cards (±4°). */
const tilt = (card: number) => ((card * 37) % 9) - 4;
const tf = (dx: number, dy: number, rot: number, scale: number) => `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${scale})`;

// Where collected cards go: the pile of whoever won the trick (kept after the trick is gone).
let pile: Pt | null = null;
watchEffect(() => {
  const t = props.g.trick;
  if (t && t.winner >= 0) pile = props.L.seats[t.winner]?.pile ?? props.L.humanPile;
});

const items = computed(() => {
  const { g, L } = props;
  const trick = g.trick;
  if (!trick) return [];
  const cols = trickColumns(g);
  const count = trick.count;
  // Size and centre for the deepest possible stack, so nothing moves as players answer.
  const maxDepth = Math.max(1, g.active.filter(Boolean).length - 1);
  const grid = trickGrid(L, count, maxDepth);
  const tc = grid.card;
  const ch = tc * 1.4;
  const colW = tc + grid.dx * maxDepth;
  const rowH = ch + grid.dy * maxDepth;
  const gapX = 10;
  const gapY = 12;
  const frame = bestFrame(g) === 'green' ? 'win-green' : 'win-yellow';
  const pos = (col: number, depth: number) => {
    const row = Math.floor(col / grid.perRow);
    const inRow = col % grid.perRow;
    const colsInRow = Math.min(grid.perRow, count - row * grid.perRow);
    const rowW = colsInRow * colW + (colsInRow - 1) * gapX;
    const blockH = grid.rows * rowH + (grid.rows - 1) * gapY;
    return {
      x: L.trick.x + (L.trick.w - rowW) / 2 + inRow * (colW + gapX) + depth * grid.dx,
      y: L.trick.y + (L.trick.h - blockH) / 2 + row * (rowH + gapY) + depth * grid.dy,
    };
  };
  return cols.map(({ card, col, depth, play }) => {
    const p = trick.plays[play];
    const { x, y } = pos(col, depth);
    const faceDown = p.kind === 'discard';
    const human = p.player === HUMAN;
    // durak-style: the lead lies a little askew, each answer on top turned the other way
    const rest = faceDown ? tilt(card) : depth === 0 ? -3 : 7;
    const launch = human ? launchOf(card) : undefined;
    const from = L.seats[p.player]?.avatar ?? { x: L.w / 2, y: 0 };
    const fromTf = launch
      ? tf(launch.x - x - tc / 2, launch.y - y - ch / 2, launch.rotate, (launch.w * launch.scale) / tc)
      : human
        ? ''
        : tf(from.x - x - tc / 2, from.y - y - ch / 2, -20, 0.6);
    return {
      card,
      x,
      y,
      tc,
      rest,
      faceDown,
      human,
      z: 10 + play * 6 + col,
      frame: play === trick.bestIndex ? frame : '',
      fromTf,
      fromOpacity: launch ? 1 : 0,
      dur: p.kind === 'beat' ? 250 : 300,
    };
  });
});

function onEnter(el: Element, done: () => void) {
  const e = el as HTMLElement;
  const from = e.dataset.from;
  if (!from || typeof e.animate !== 'function') return done();
  const a = e.animate([{ transform: from, opacity: Number(e.dataset.fromOpacity) }, { transform: e.style.transform, opacity: 1 }], {
    duration: Number(e.dataset.dur),
    easing: 'ease-out',
  });
  a.onfinish = () => done();
  a.oncancel = () => done();
}

function onLeave(el: Element, done: () => void) {
  const e = el as HTMLElement;
  if (typeof e.animate !== 'function') return done();
  const x = Number(e.dataset.x);
  const y = Number(e.dataset.y);
  const tc = Number(e.dataset.w);
  const rest = Number(e.dataset.rest);
  const to = pile;
  const target = tf(to ? to.x - x - tc / 2 : 0, to ? to.y - y - (tc * 1.4) / 2 : 0, rest, 0.35);
  const a = e.animate([{ transform: e.style.transform, opacity: 1 }, { transform: target, opacity: 0.2 }], { duration: 400, easing: 'ease-in', fill: 'forwards' });
  a.onfinish = () => done();
  a.oncancel = () => done();
}
</script>

<template>
  <TransitionGroup :css="false" @enter="onEnter" @leave="onLeave">
    <div
      v-for="it in items"
      :key="it.card"
      :class="['pointer-events-none absolute', it.frame]"
      :data-x="it.x"
      :data-y="it.y"
      :data-w="it.tc"
      :data-rest="it.rest"
      :data-from="it.fromTf"
      :data-from-opacity="it.fromOpacity"
      :data-dur="it.dur"
      :style="{
        left: `${it.x}px`,
        top: `${it.y}px`,
        zIndex: it.z,
        borderRadius: `${it.tc * 0.06}px`,
        perspective: '600px',
        transform: `translate(0px, 0px) rotate(${it.rest}deg) scale(1)`,
      }"
    >
      <!-- the human's own throw turns over to its back -->
      <div v-if="it.faceDown && it.human" class="anim-flip-to-back relative" style="transform-style: preserve-3d">
        <div style="backface-visibility: hidden">
          <CardFace :card="it.card" :width="it.tc" />
        </div>
        <div style="backface-visibility: hidden; position: absolute; inset: 0; transform: rotateY(180deg)">
          <CardBack :width="it.tc" />
        </div>
      </div>
      <CardBack v-else-if="it.faceDown" :width="it.tc" />
      <CardFace v-else :card="it.card" :width="it.tc" />
    </div>
  </TransitionGroup>
</template>
