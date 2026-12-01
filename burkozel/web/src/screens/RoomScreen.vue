<script setup lang="ts">
import Avatar from '../components/Avatar.vue';
import Coin from '../components/Coin.vue';
import TableBackground from '../components/TableBackground.vue';
import { useT } from '../composables/useT';
import { longNum } from '../online/format';
import OnlineNotice from '../online/OnlineNotice.vue';
import RoomBadges from '../online/RoomBadges.vue';
import { useOnline } from '../stores/online';

/** Waiting room: the table's seats filling up; the owner may start with computer players. */
const t = useT();
const on = useOnline();
const AVATAR = 72;
</script>

<template>
  <div v-if="on.myRoom" class="fixed inset-0 flex flex-col text-white">
    <TableBackground />
    <div class="pt-safe pb-safe relative z-10 mx-auto flex h-full w-full max-w-[520px] flex-col px-4">
      <h1 class="pt-4 text-center text-[22px] font-black drop-shadow">{{ t('waitingTitle') }}</h1>
      <div class="mt-2 flex items-center justify-center gap-3">
        <span class="flex items-center gap-1.5 text-[22px] font-black tabular-nums">
          {{ on.myRoom.stake > 0 ? longNum(on.myRoom.stake) : t('freeStake') }} <Coin v-if="on.myRoom.stake > 0" :size="20" />
        </span>
        <RoomBadges :room="on.myRoom" />
      </div>

      <div class="grid flex-1 place-items-center">
        <div :class="['grid gap-x-6 gap-y-7', on.myRoom.seats.length > 2 ? 'grid-cols-2' : 'grid-cols-1']">
          <div v-for="(s, i) in on.myRoom.seats" :key="i" class="flex w-[120px] flex-col items-center gap-1.5">
            <div v-if="s?.uid" class="anim-seat-in">
              <Avatar :n="s.avatar ?? 3" :size="AVATAR" :ring="s.uid === on.uid ? 'partner' : 'gold'" />
            </div>
            <div v-else class="grid place-items-center rounded-full border-[3px] border-dashed border-white/55" :style="{ width: `${AVATAR}px`, height: `${AVATAR}px` }">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="anim-hourglass text-white/70" aria-hidden="true">
                <path d="M6 3h12M6 21h12M7.5 3.5 12 12l4.5-8.5M7.5 20.5 12 12l4.5 8.5" />
              </svg>
            </div>
            <span class="max-w-full truncate rounded-full bg-black/35 px-2.5 text-[14px] font-bold leading-6">{{ s?.uid ? s.nick : t('waitingSeat') }}</span>
          </div>
        </div>
      </div>

      <div class="flex flex-col items-center gap-3 pb-6">
        <template v-if="on.myRoom.owner === on.uid">
          <button type="button" :disabled="on.busy" class="btn-gold btn-gold-big w-full max-w-[320px] disabled:opacity-60" @click="on.startWithBots()">
            {{ t('startWithBots') }}
          </button>
          <p class="-mt-1 text-center text-[13px] font-bold text-white/65">{{ t('startWithBotsNote') }}</p>
        </template>
        <button
          type="button"
          :disabled="on.busy"
          class="min-h-[48px] w-full max-w-[320px] rounded-[14px] bg-black/30 text-[17px] font-black ring-1 ring-white/20"
          @click="on.leaveRoom()"
        >
          {{ t('leaveRoom') }}
        </button>
      </div>
    </div>
    <OnlineNotice />
  </div>
</template>
