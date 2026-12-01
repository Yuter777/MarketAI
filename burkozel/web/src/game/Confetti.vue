<script setup lang="ts">
const props = defineProps<{ w: number; h: number }>();
const COLORS = ['#f5e04a', '#7ed957', '#ff6b6b', '#5ec8ff', '#ffffff', '#ff9f43'];
const bits = Array.from({ length: 70 }, (_, i) => {
  const size = 6 + Math.random() * 6;
  return {
    left: Math.random() * props.w,
    size,
    color: COLORS[i % COLORS.length],
    vars: {
      '--fall': `${props.h + 40}px`,
      '--spin': `${Math.random() * 720 - 360}deg`,
      '--dur': `${2.2 + Math.random() * 1.8}s`,
      '--delay': `${Math.random() * 1.5}s`,
    },
  };
});
</script>

<template>
  <div class="pointer-events-none absolute inset-0 overflow-hidden">
    <div
      v-for="(b, i) in bits"
      :key="i"
      class="confetti-bit absolute rounded-sm"
      :style="{ left: `${b.left}px`, top: '-20px', width: `${b.size}px`, height: `${b.size * 0.5}px`, background: b.color, ...b.vars }"
    />
  </div>
</template>
