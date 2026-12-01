<script setup lang="ts">
import { ICON_PATHS, type IconName } from '@core/ui/iconPaths';

withDefaults(defineProps<{ name: IconName; size?: number }>(), { size: 20 });
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    :fill="name === 'play' ? 'currentColor' : 'none'"
    stroke="currentColor"
    :stroke-width="name === 'play' ? 0 : 2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="ICON_PATHS[name]" />
  </svg>
</template>
