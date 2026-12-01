<script setup lang="ts">
/** A small gold coin. */
withDefaults(defineProps<{ size?: number }>(), { size: 18 });
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true" class="shrink-0">
    <defs>
      <linearGradient id="coin-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe680" />
        <stop offset="1" stop-color="#d4a017" />
      </linearGradient>
    </defs>
    <circle cx="12" cy="12" r="11" fill="url(#coin-g)" stroke="#9a7410" stroke-width="1.2" />
    <circle cx="12" cy="12" r="7.5" fill="none" stroke="#b8860b" stroke-width="1.2" opacity="0.8" />
    <path d="M12 7.5 L13.4 10.6 L16.6 11 L14.2 13.1 L14.9 16.3 L12 14.6 L9.1 16.3 L9.8 13.1 L7.4 11 L10.6 10.6 Z" fill="#b8860b" opacity="0.85" />
  </svg>
</template>
