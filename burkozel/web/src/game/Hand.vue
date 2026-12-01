<script setup lang="ts">
import { suitOf } from '@core/engine/deck';
import type { Card, GameState } from '@core/engine/types';
import { comboKindForHuman } from '@core/store/gameRules';
import { cardName } from '@core/ui/cardArt';
import { beatableCards, handOrder, isHumanTurn } from '@core/ui/game/logic';
import type { TableLayout } from '@core/ui/geometry';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import CardFace from '../components/CardFace.vue';
import { useGame } from '../stores/game';

/**
 * The human's hand: big cards along the bottom edge, always sorted from the
 * left with each suit in its own group. Tap a card to pick it up (a lead picks
 * up its whole suit), or drag it up onto the table. When answering, the cards
 * that can beat stand a little higher with a soft light behind them.
 *
 * Taps and drags are read from plain pointer events (one finger, mouse or pen):
 * a finger that moves less than TAP_SLOP is a tap, however it wobbles.
 */
const props = defineProps<{ g: GameState; L: TableLayout; hidden: boolean }>();
const game = useGame();

/** How far up a card must be dragged to count as "thrown on the table". */
const DROP_DISTANCE = 60;
/** A quick flick upwards also throws the card, even if it travelled less. */
const FLICK_DISTANCE = 30;
const FLICK_SPEED = 450;
/** Moving less than this between down and up is a tap, not a drag. */
const TAP_SLOP = 18;
/** The card starts following the finger after this much movement. */
const DRAG_START = 4;

interface Press {
  card: Card;
  id: number;
  x: number;
  y: number;
  dragging: boolean;
  samples: { t: number; y: number }[];
}
let press: Press | null = null;
const drag = ref<{ card: Card; dx: number; dy: number } | null>(null);

// Shake only right after an invalid move (not later when a card gets selected).
const shaking = ref(0);
let shakeTimer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => game.shake,
  (v) => {
    if (!v) return;
    shaking.value = v;
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => (shaking.value = 0), 350);
  },
);
onBeforeUnmount(() => clearTimeout(shakeTimer));

const view = computed(() => {
  const { g, L } = props;
  const cards = handOrder(g);
  const combo = !!comboKindForHuman(g);
  const canAct = isHumanTurn(g) || combo;
  const beatable = beatableCards(g);
  const cw = L.handCard;
  // Suit groups: cards of one suit overlap, a gap separates suits.
  const n = cards.length;
  let inStep = cw * 0.56;
  let gapStep = cw * 0.86 + 10;
  const steps = cards.slice(1).map((c, i) => (suitOf(c) === suitOf(cards[i]) ? inStep : gapStep));
  const raw = cw + steps.reduce((a, b) => a + b, 0);
  const avail = L.w - L.pad * 2;
  if (raw > avail) {
    const f = (avail - cw) / Math.max(1, raw - cw);
    inStep *= f;
    gapStep *= f;
    for (let i = 0; i < steps.length; i++) steps[i] *= f;
  }
  const total = cw + steps.reduce((a, b) => a + b, 0);
  const xs: number[] = [];
  let x = (L.w - total) / 2;
  for (let i = 0; i < n; i++) {
    if (i > 0) x += steps[i - 1];
    xs.push(x);
  }
  const mid = (n - 1) / 2;
  return {
    cw,
    canAct,
    items: cards.map((card, i) => {
      const off = i - mid;
      const isSel = combo || game.selected.includes(card);
      const canBeat = beatable.has(card);
      return { card, i, x: xs[i], top: L.handTop + off * off * 2.5, rot: off * 3.5, isSel, canBeat, lift: isSel ? -26 : canBeat ? -12 : 0 };
    }),
  };
});

function onDown(card: Card, e: PointerEvent) {
  if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
  try {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  } catch {
    /* capture is a nicety: moves and the release still reach the card */
  }
  press = { card, id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false, samples: [{ t: e.timeStamp, y: e.clientY }] };
}

function onMove(e: PointerEvent) {
  const p = press;
  if (!p || e.pointerId !== p.id) return;
  const dx = e.clientX - p.x;
  const dy = e.clientY - p.y;
  p.samples.push({ t: e.timeStamp, y: e.clientY });
  if (p.samples.length > 8) p.samples.shift();
  if (!p.dragging) {
    if (!view.value.canAct || Math.hypot(dx, dy) < DRAG_START) return;
    p.dragging = true;
  }
  drag.value = { card: p.card, dx, dy };
}

/** Upward speed at the end of the drag, px/s (negative = up). */
function speedY(p: Press, now: number, y: number): number {
  const recent = p.samples.filter((s) => now - s.t < 120);
  const first = recent[0] ?? p.samples[p.samples.length - 1];
  const dt = now - first.t;
  return dt > 0 ? ((y - first.y) / dt) * 1000 : 0;
}

function onUp(e: PointerEvent) {
  const p = press;
  if (!p || e.pointerId !== p.id) return;
  press = null;
  const dx = e.clientX - p.x;
  const dy = e.clientY - p.y;
  if (Math.hypot(dx, dy) < TAP_SLOP) {
    drag.value = null;
    game.tapCard(p.card);
    return;
  }
  if (p.dragging) {
    const up = -dy;
    // play first: the card's on-screen place (where it was dropped) is measured for the flight
    if (up > DROP_DISTANCE || (up > FLICK_DISTANCE && speedY(p, e.timeStamp, e.clientY) < -FLICK_SPEED)) game.dragPlay(p.card);
  }
  drag.value = null;
}

function onCancel(e: PointerEvent) {
  if (!press || e.pointerId !== press.id) return;
  press = null;
  drag.value = null;
}

function onKey(card: Card, e: KeyboardEvent) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  game.tapCard(card);
}

const glowStyle = computed(() => {
  const cw = view.value.cw;
  return {
    left: '-14px',
    top: '-14px',
    width: `${cw + 28}px`,
    height: `${cw * 1.4 + 28}px`,
    borderRadius: `${cw * 0.16}px`,
    background: 'radial-gradient(closest-side, rgba(255, 236, 150, 0.5), rgba(255, 236, 150, 0.18) 70%, rgba(255, 236, 150, 0))',
    zIndex: -1,
  };
});
</script>

<template>
  <template v-if="!hidden">
    <!--
      Layers per card: place in the hand (slides when re-sorted) › drop-in when dealt ›
      shake after a wrong move › drag offset › the card itself (lift, tilt, size).
    -->
    <div
      v-for="it in view.items"
      :key="it.card"
      class="absolute"
      :style="{
        left: '0px',
        top: `${it.top}px`,
        zIndex: drag?.card === it.card ? 200 : 20 + it.i,
        transform: `translateX(${it.x}px)`,
        transition: 'transform 0.3s ease-out, top 0.3s ease-out',
      }"
    >
      <div class="anim-hand-in">
        <div :class="it.isSel && shaking ? (shaking % 2 ? 'anim-shake' : 'anim-shake-b') : ''">
          <div :style="drag?.card === it.card ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined">
            <div
              :data-card="it.card"
              :aria-label="cardName(it.card)"
              role="button"
              tabindex="0"
              :aria-pressed="it.isSel"
              :class="['relative touch-none rounded-[6%]', it.isSel ? 'card-selected' : '']"
              :style="{
                cursor: view.canAct ? 'grab' : 'default',
                transform: `translateY(${it.lift}px) rotate(${drag?.card === it.card ? 0 : it.rot}deg) scale(${drag?.card === it.card ? 1.15 : 1})`,
                transition: 'transform 0.15s ease-out',
              }"
              @pointerdown="onDown(it.card, $event)"
              @pointermove="onMove"
              @pointerup="onUp"
              @pointercancel="onCancel"
              @lostpointercapture="onCancel"
              @keydown="onKey(it.card, $event)"
            >
              <!-- soft light behind a card that can beat (a plain gradient: cheap to draw) -->
              <div v-if="it.canBeat && !it.isSel" class="pointer-events-none absolute" :style="glowStyle" />
              <CardFace :card="it.card" :width="view.cw" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </template>
</template>
