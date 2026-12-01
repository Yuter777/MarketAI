<script setup lang="ts">
import Coin from '../components/Coin.vue';
import Icon from '../components/Icon.vue';
import type { RoomRow } from '../stores/online';
import { shortNum } from './format';
import LockIcon from './LockIcon.vue';
import RoomBadges from './RoomBadges.vue';

/** Tables waiting for players: who sits there, the bet, seats taken, rules. */
defineProps<{ rooms: RoomRow[]; empty: string; locked?: boolean }>();
const emit = defineEmits<{ pick: [room: RoomRow] }>();
const names = (r: RoomRow) =>
  r.seats
    .filter((s) => s?.uid)
    .map((s) => s!.nick)
    .join(', ');
const taken = (r: RoomRow) => r.seats.filter((s) => s?.uid).length;
</script>

<template>
  <p v-if="rooms.length === 0" class="px-4 py-10 text-center text-[15px] font-bold text-white/70">{{ empty }}</p>
  <ul v-else class="divide-y divide-white/15">
    <li v-for="r in rooms" :key="r.id">
      <button type="button" class="flex w-full flex-col gap-1 px-2 py-2.5 text-left active:bg-white/10" @click="emit('pick', r)">
        <span class="truncate text-center text-[16px] font-extrabold text-white">{{ names(r) }}</span>
        <span class="flex items-center gap-2">
          <span v-if="locked" class="text-white/70"><LockIcon /></span>
          <span class="flex items-center gap-1 text-[20px] font-black tabular-nums">{{ r.stake > 0 ? shortNum(r.stake) : '0' }} <Coin :size="18" /></span>
          <span class="flex items-center gap-1 text-[18px] font-black tabular-nums text-white/90">
            {{ taken(r) }}/{{ r.seats.length }}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
            </svg>
          </span>
          <span class="ml-auto"><RoomBadges :room="r" /></span>
          <span class="grid h-7 w-7 place-items-center rounded-full bg-white/15"><Icon name="play" :size="14" /></span>
        </span>
      </button>
    </li>
  </ul>
</template>
