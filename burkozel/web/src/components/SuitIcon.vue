<script setup lang="ts">
import type { Suit } from '@core/engine/types';
import { SUIT_COLOR, SUIT_PATHS } from '@core/ui/suits';

withDefaults(defineProps<{ suit: Suit; size?: number; color?: string }>(), { size: 16 });
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 100 100" aria-hidden="true">
    <path :d="SUIT_PATHS[suit]" :fill="color ?? SUIT_COLOR[suit]" />
  </svg>
</template>
