<script setup lang="ts">
import type { TableLayout } from '@core/ui/geometry';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';

/** Big faded writing in the middle of the table that waits for a tap. */
withDefaults(defineProps<{ L: TableLayout; silent?: boolean }>(), { silent: false });
const t = useT();
const game = useGame();
</script>

<template>
  <button type="button" class="absolute inset-0 z-[80] cursor-pointer" :aria-label="t('tapToStart')" @click="game.tapScreen()">
    <span
      v-if="!silent"
      class="table-writing anim-pulse-text absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[26px]"
      :style="{ top: `${L.trick.y + L.trick.h / 2}px` }"
    >
      {{ t('tapToStart') }}
    </span>
  </button>
</template>
