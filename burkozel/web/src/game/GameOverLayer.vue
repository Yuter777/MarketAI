<script setup lang="ts">
import type { GameState } from '@core/engine/types';
import { HUMAN } from '@core/ui/game/logic';
import type { TableLayout } from '@core/ui/geometry';
import { teamName } from '@core/ui/names';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import GoldButton from '../components/GoldButton.vue';
import SeatAvatar from '../components/SeatAvatar.vue';
import { SPEED } from '../composables/speed';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';
import { useSettings } from '../stores/settings';
import Confetti from './Confetti.vue';
import FinalStandings from './FinalStandings.vue';
import { GAME_OVER_DELAY_MS } from './timing';

const props = defineProps<{ g: GameState; L: TableLayout }>();
const t = useT();
const game = useGame();
const settings = useSettings();

const show = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
watch(
  () => props.g.phase === 'gameOver',
  (over) => {
    clearTimeout(timer);
    show.value = false;
    if (over) timer = setTimeout(() => (show.value = true), GAME_OVER_DELAY_MS * SPEED);
  },
  { immediate: true },
);
onBeforeUnmount(() => clearTimeout(timer));

const won = computed(() => props.g.winnerTeam === props.g.players[HUMAN].team);
const winnerSeat = computed(() => (props.g.winnerTeam >= 0 ? props.g.teams[props.g.winnerTeam].members[0] : HUMAN));
</script>

<template>
  <div v-if="g.phase === 'gameOver' && show" class="anim-fade-in absolute inset-0 z-[150] grid place-items-center bg-[#0b1a2b]/85">
    <Confetti v-if="won" :w="L.w" :h="L.h" />
    <div class="relative flex max-h-full flex-col items-center gap-2.5 overflow-y-auto px-4 py-4 text-center">
      <div class="anim-winner-pop">
        <SeatAvatar :seat="winnerSeat" :size="Math.round(L.avatar * 1.5)" />
      </div>
      <div class="text-[32px] font-black text-[#f5e04a] drop-shadow">{{ won ? t('youWon') : t('youLost') }}</div>
      <div v-if="g.winnerTeam >= 0" class="text-lg font-bold text-white/85">{{ t('winnerIs', { name: teamName(g, g.winnerTeam, settings.lang) }) }}</div>
      <FinalStandings :g="g" :width="Math.min(L.w - 32, 400)" />
      <div class="mt-1 flex gap-3">
        <GoldButton v-if="game.online" @click="game.leaveOnline()">{{ t('backToLobby') }}</GoldButton>
        <template v-else>
          <GoldButton @click="game.newGame()">{{ t('playAgain') }}</GoldButton>
          <GoldButton @click="game.setScreen('home')">{{ t('menu') }}</GoldButton>
        </template>
      </div>
    </div>
  </div>
</template>
