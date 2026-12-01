<script setup lang="ts">
import type { TableLayout } from '@core/ui/geometry';
import { computed } from 'vue';
import SuitIcon from '../components/SuitIcon.vue';
import { useGame } from '../stores/game';

/** Combination / trump-change banner: big yellow word over the table, always centred and fitting the width. */
const props = defineProps<{ L: TableLayout }>();
const game = useGame();
const size = computed(() => {
  const b = game.banner;
  const len = b ? b.text.length + (b.suit !== undefined ? 2.5 : 0) : 1;
  return Math.round(Math.max(24, Math.min(44, (props.L.w - 24) / (len * 0.66))));
});
</script>

<template>
  <div class="pointer-events-none absolute inset-x-0 z-[90] flex justify-center" :style="{ top: `${L.trick.y + L.trick.h * 0.12}px` }">
    <Transition name="banner">
      <div
        v-if="game.banner"
        :key="game.banner.id"
        class="flex items-center gap-2 whitespace-nowrap font-black text-[#f5e04a]"
        :style="{ fontSize: `${size}px`, textShadow: '0 3px 0 #6b5a00, 0 6px 18px rgba(0,0,0,0.6)', WebkitTextStroke: '1.5px #4a3d00' }"
      >
        {{ game.banner.text }}
        <span v-if="game.banner.suit !== undefined" class="grid place-items-center rounded-full bg-white shadow-lg" :style="{ width: `${size * 1.3}px`, height: `${size * 1.3}px` }">
          <SuitIcon :suit="game.banner.suit" :size="Math.round(size * 0.85)" />
        </span>
      </div>
    </Transition>
  </div>
</template>
