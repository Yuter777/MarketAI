<script setup lang="ts">
import { currentActor } from '@core/engine/game';
import { comboKindForHuman } from '@core/store/gameRules';
import { HUMAN, isHumanTurn } from '@core/ui/game/logic';
import { computed } from 'vue';
import Icon from '../components/Icon.vue';
import PlayModeTag from '../components/PlayModeTag.vue';
import TableBackground from '../components/TableBackground.vue';
import { useGameDriver } from '../composables/useGameDriver';
import { useT } from '../composables/useT';
import { useTableLayout } from '../composables/useTableLayout';
import ComboBanner from '../game/ComboBanner.vue';
import DealOverlay from '../game/DealOverlay.vue';
import DeckView from '../game/DeckView.vue';
import ExitDialog from '../game/ExitDialog.vue';
import GameOverLayer from '../game/GameOverLayer.vue';
import Hand from '../game/Hand.vue';
import HintDialog from '../game/HintDialog.vue';
import InfoPanel from '../game/InfoPanel.vue';
import PenaltyFloats from '../game/PenaltyFloats.vue';
import PenaltyNumber from '../game/PenaltyNumber.vue';
import RedealDialog from '../game/RedealDialog.vue';
import RoundEndLayer from '../game/RoundEndLayer.vue';
import SeatView from '../game/SeatView.vue';
import TapToContinue from '../game/TapToContinue.vue';
import TrickPile from '../game/TrickPile.vue';
import TrickView from '../game/TrickView.vue';
import { useGame } from '../stores/game';
import { useSettings } from '../stores/settings';

/** The table: other players, deck, cards on the table, the human's hand and all overlays. */
useGameDriver();
const t = useT();
const game = useGame();
const settings = useSettings();
const L = useTableLayout(() => game.game?.numSeats ?? 4);

const dealing = computed(() => game.intro !== 'done');
const thinkingSeat = computed(() => {
  const g = game.game;
  if (!g) return -1;
  const actor = currentActor(g);
  return g.phase === 'combo' ? g.comboLeader : g.phase === 'redeal' ? g.roundStarter : actor !== null && actor !== HUMAN ? actor : -1;
});
const canTapTable = computed(() => {
  const g = game.game;
  return !!g && (isHumanTurn(g) || !!comboKindForHuman(g) || (g.phase === 'trickEnd' && settings.collect === 'tap'));
});
const tagStyle = computed(() => {
  const n = game.game?.numSeats ?? 4;
  const top = L.value.top;
  // 3 players — top middle; 2 — under the menu button (the opponent's bubble opens on the left); 4 — under the sound button
  if (n === 3) return { left: '50%', top: `${top + 20}px`, transform: 'translateX(-50%)' };
  if (n === 2) return { right: '10px', top: `${top + 62}px` };
  return { left: '10px', top: `${top + 62}px` };
});
</script>

<template>
  <div v-if="!game.game" class="fixed inset-0 grid place-items-center text-white">
    <TableBackground :table="1" />
    <p v-if="game.online" class="relative text-[17px] font-bold text-white/85">{{ t('loadingGame') }}</p>
  </div>
  <div v-else class="fixed inset-0 overflow-hidden">
    <TableBackground :table="game.tableId" />
    <div data-table-column class="absolute inset-y-0 select-none" :style="{ left: `${L.left}px`, width: `${L.w}px` }">
      <!-- top buttons -->
      <div class="absolute z-40 flex w-full justify-between px-2.5" :style="{ top: `${L.top + 6}px` }">
        <button type="button" class="btn-ghost" :aria-label="t('sound')" @click="settings.set('sound', !settings.sound)">
          <Icon :name="settings.sound ? 'soundOn' : 'soundOff'" :size="22" />
        </button>
        <button type="button" class="btn-ghost" :aria-label="t('menu')" @click="game.setExitDialog(true)">
          <Icon name="menu" :size="22" />
        </button>
      </div>

      <!-- online or against the computer, where the table has room -->
      <div class="pointer-events-none absolute z-40" :style="tagStyle">
        <PlayModeTag :online="!!game.online" :label="t(game.online ? 'badgeOnline' : 'badgeOffline')" />
      </div>

      <template v-for="(_, seat) in game.game.players" :key="seat">
        <SeatView v-if="seat !== HUMAN" :g="game.game" :L="L" :seat="seat" :thinking="thinkingSeat === seat && !dealing" :hide-cards="dealing" />
      </template>

      <DeckView :g="game.game" :L="L" :dealing="dealing" />

      <!-- the middle of the table is the "play" button -->
      <button
        type="button"
        aria-label="table"
        class="absolute z-[45] rounded-3xl"
        :style="{ left: `${L.trick.x}px`, top: `${L.trick.y}px`, width: `${L.trick.w}px`, height: `${L.trick.h}px`, cursor: canTapTable ? 'pointer' : 'default' }"
        @click="game.tapTable()"
      />
      <TrickView :g="game.game" :L="L" />

      <PenaltyNumber
        :value="game.game.teams[game.game.players[HUMAN].team].penalty"
        :x="L.humanPenalty.x"
        :y="L.humanPenalty.y"
        :size="Math.round(L.avatar * 0.6)"
      />
      <div v-if="!game.game.active[HUMAN]" class="table-writing absolute left-1/2 -translate-x-1/2 text-[15px]" :style="{ top: `${L.humanPenalty.y + 14}px` }">
        {{ t('out') }}
      </div>
      <InfoPanel :g="game.game" :L="L" :thinking-seat="dealing ? -1 : thinkingSeat" />
      <Hand :g="game.game" :L="L" :hidden="dealing" />

      <!-- the human's taken tricks, lower right -->
      <TrickPile :count="game.game.tricksWon[HUMAN]" :x="L.humanPile.x" :y="L.humanPile.y" :w="L.humanPileW" />

      <ComboBanner :L="L" />
      <div class="pointer-events-none absolute inset-x-0 z-[95] flex justify-center" :style="{ top: `${L.trick.y + L.trick.h - 28}px` }">
        <Transition name="toast">
          <div v-if="game.toast" :key="game.toast.id" class="whitespace-nowrap rounded-full bg-black/70 px-3 py-1 text-[13px] font-bold text-white">
            {{ game.toast.text }}
          </div>
        </Transition>
      </div>

      <PenaltyFloats :g="game.game" :L="L" />
      <DealOverlay v-if="game.intro === 'dealing'" :key="`${game.game.round}-${game.game.redeals}`" :g="game.game" :L="L" @done="game.finishDeal()" />
      <TapToContinue v-if="game.intro === 'tap'" :L="L" />
      <RoundEndLayer v-if="game.intro === 'done'" :g="game.game" :L="L" />
      <GameOverLayer :g="game.game" :L="L" />
    </div>

    <RedealDialog :g="game.game" />
    <HintDialog />
    <ExitDialog />
  </div>
</template>
