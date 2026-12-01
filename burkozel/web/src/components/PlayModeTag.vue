<script setup lang="ts">
import ComputerIcon from './ComputerIcon.vue';

/** "Online" (green) or "Offline" (grey) tag at the table. */
defineProps<{ online: boolean; label: string }>();
</script>

<template>
  <span
    :class="[
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-black uppercase tracking-wide shadow',
      online ? 'bg-emerald-500 text-white' : 'bg-black/40 text-white/85',
    ]"
  >
    <span v-if="online" class="h-1.5 w-1.5 rounded-full bg-white" />
    <ComputerIcon v-else :size="12" />
    {{ label }}
  </span>
</template>
