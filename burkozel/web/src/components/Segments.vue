<script setup lang="ts" generic="V extends string | number">
import Check from './Check.vue';

/** White pill bar with one choice ticked (like a segmented control). */
interface SegmentOption<T> {
  v: T;
  label: string;
  /** Spoken name when the label is a symbol (▶, ▶▶). */
  aria?: string;
  small?: boolean;
}

defineProps<{ value: V; options: SegmentOption<V>[] }>();
const emit = defineEmits<{ change: [v: V] }>();
</script>

<template>
  <div class="flex overflow-hidden rounded-2xl bg-white/95 shadow-md">
    <button
      v-for="(o, i) in options"
      :key="o.v"
      type="button"
      :aria-label="o.aria"
      :aria-pressed="value === o.v"
      :class="[
        'flex min-h-[48px] flex-1 items-center justify-center gap-1 font-black',
        o.small ? 'text-[15px]' : 'text-[18px]',
        value === o.v ? 'bg-white text-[#1e4f8a]' : 'bg-[#e7eef7] text-[#5b7aa3]',
        i > 0 ? 'border-l border-[#c9d6e6]' : '',
      ]"
      @click="emit('change', o.v)"
    >
      {{ o.label }}
      <Check v-if="value === o.v" />
    </button>
  </div>
</template>
