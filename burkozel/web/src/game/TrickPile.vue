<script setup lang="ts">
import CardBack from '../components/CardBack.vue';

/** A face-down pile of taken tricks. */
defineProps<{ count: number; x: number; y: number; w: number }>();
</script>

<template>
  <div v-if="count > 0" class="pointer-events-none absolute" :style="{ left: `${x - w / 2}px`, top: `${y - w * 0.7}px`, width: `${w}px`, height: `${w * 1.4}px` }">
    <div
      v-for="i in Math.min(4, count)"
      :key="i"
      class="absolute"
      :style="{ left: `${(i - 1) * 1.5}px`, top: `${-(i - 1) * 1.5}px`, transform: `rotate(${((i - 1) % 2 ? 1 : -1) * (6 + (i - 1) * 3)}deg)` }"
    >
      <CardBack :width="w" />
    </div>
  </div>
</template>
