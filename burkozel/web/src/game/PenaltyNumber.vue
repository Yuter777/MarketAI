<script setup lang="ts">
import { useCountUp } from '../composables/useCountUp';

/** Big, faded penalty number on the table; counts up when it changes. */
const props = defineProps<{ value: number; x: number; y: number; size: number }>();
const shown = useCountUp(() => props.value);
</script>

<template>
  <div class="table-writing pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 tabular-nums" :style="{ left: `${x}px`, top: `${y}px`, fontSize: `${size}px` }">
    {{ shown }}
  </div>
</template>
