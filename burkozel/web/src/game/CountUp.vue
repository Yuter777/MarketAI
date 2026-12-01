<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { SPEED } from '../composables/speed';

/** A number that counts up from 0 once it appears (ease-out, after `delay` seconds). */
const props = withDefaults(defineProps<{ value: number; delay?: number; duration?: number }>(), { delay: 0, duration: 0.9 });
const shown = ref(0);
let timer: ReturnType<typeof setTimeout> | undefined;
let raf = 0;
onMounted(() => {
  timer = setTimeout(() => {
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / (props.duration * 1000 * SPEED));
      shown.value = Math.round(props.value * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }, props.delay * 1000 * SPEED);
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  cancelAnimationFrame(raf);
});
</script>

<template>{{ shown }}</template>
