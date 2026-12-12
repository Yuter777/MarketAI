<script setup lang="ts">
/** Two people and a signal arc: playing online with other people. */
withDefaults(defineProps<{ size?: number }>(), { size: 24 });
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="8" cy="10" r="3" />
    <circle cx="16" cy="10" r="3" />
    <path d="M2.5 20c.6-2.8 2.8-4.5 5.5-4.5s4.9 1.7 5.5 4.5M10.5 20c.6-2.8 2.8-4.5 5.5-4.5s4.9 1.7 5.5 4.5" />
    <path d="M7 4.2a7.5 7.5 0 0 1 10 0" />
  </svg>
</template>
