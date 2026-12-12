<script setup lang="ts">
import { useSecondsLeft } from '../composables/useNow';

/** Online: seconds left to move (the computer moves for a player who waits too long). */
const props = defineProps<{ until: number }>();
const s = useSecondsLeft(() => props.until);
</script>

<template>
  <span v-if="s <= 20" :class="['ml-1 font-black tabular-nums', s <= 5 ? 'text-rose-600' : 'text-[#1d3557]/70']">{{ s }}</span>
</template>
