<script setup lang="ts">
import ModeIcon from '../components/ModeIcon.vue';
import type { RoomRow } from '../stores/online';

/** Small icons for a room's rules: 2×2, the penalty limit, trump change, Bura wins, redeal. */
defineProps<{ room: Pick<RoomRow, 'mode' | 'penalty_limit' | 'trump_change' | 'bura_wins' | 'redeal'> }>();
</script>

<template>
  <span class="flex items-center gap-1.5 text-white/75">
    <span v-if="room.mode === '2x2'" class="rounded border border-white/50 px-1 text-[12px] font-black leading-4">2×2</span>
    <span class="rounded border border-white/50 px-1 text-[12px] font-black leading-4">{{ room.penalty_limit }}</span>
    <ModeIcon v-if="room.trump_change" mode="trumpChange" :size="17" />
    <ModeIcon v-if="room.bura_wins" mode="buraWinsRound" :size="17" />
    <ModeIcon v-if="room.redeal" mode="redeal" :size="17" />
  </span>
</template>
