<script setup lang="ts" generic="V">
/** One settings line: yellow label, then ◀ value ▶ to step through the options. */
const props = defineProps<{ label: string; value: V; options: V[] }>();
const emit = defineEmits<{ change: [v: V] }>();
const step = (d: number) => {
  const i = Math.max(0, props.options.indexOf(props.value));
  emit('change', props.options[(i + d + props.options.length) % props.options.length]);
};
</script>

<template>
  <div class="flex items-center justify-between gap-2 border-b border-white/10 py-2.5 last:border-0">
    <div class="min-w-0 flex-1 truncate text-[16px] font-extrabold text-[#f5e04a]">{{ label }}</div>
    <div class="flex items-center gap-1.5">
      <button type="button" class="btn-arrow" aria-label="◀" @click="step(-1)">◀</button>
      <div class="value-field"><slot /></div>
      <button type="button" class="btn-arrow" aria-label="▶" @click="step(1)">▶</button>
    </div>
  </div>
</template>
