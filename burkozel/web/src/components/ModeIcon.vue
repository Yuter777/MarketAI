<script setup lang="ts">
import { MODE_ICON_PATHS } from '@core/ui/modeIcons';

/** Line icon of a game mode (trump change, Bura wins, redeal). */
withDefaults(defineProps<{ mode: string; size?: number; stroke?: number }>(), { size: 18, stroke: 1.9 });
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" :stroke-width="stroke" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="MODE_ICON_PATHS[mode]" />
  </svg>
</template>
