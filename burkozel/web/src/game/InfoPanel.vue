<script setup lang="ts">
import { sumPoints } from '@core/engine/deck';
import type { GameState } from '@core/engine/types';
import type { TKey } from '@core/i18n/dicts';
import { comboKindForHuman } from '@core/store/gameRules';
import { HUMAN, humanTally, isHumanTurn, trickComposition, trickIsOurs } from '@core/ui/game/logic';
import type { TableLayout } from '@core/ui/geometry';
import { seatName } from '@core/ui/names';
import { computed } from 'vue';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';
import { useSettings } from '../stores/settings';
import TurnSeconds from './TurnSeconds.vue';

const HIDDEN = '▒';

/** Strip above the hand: whose turn, points on the table / selected, and the human's tally. */
const props = defineProps<{ g: GameState; L: TableLayout; thinkingSeat: number }>();
const t = useT();
const game = useGame();
const settings = useSettings();
const combo = computed(() => comboKindForHuman(props.g));
const myTurn = computed(() => isHumanTurn(props.g));
const tally = computed(() => humanTally(props.g));
const comp = computed(() => trickComposition(props.g));
const ours = computed(() => trickIsOurs(props.g));
const picked = computed(() => (game.selected.length > 0 && myTurn.value ? sumPoints(game.selected) : null));
const deadlineAt = computed(() => game.online?.deadlineAt ?? 0);
</script>

<template>
  <div
    class="absolute z-30 flex items-center justify-between gap-2 rounded-full bg-black/25 px-3 text-[14px] font-extrabold text-white"
    :style="{ left: `${L.info.x}px`, top: `${L.info.y}px`, width: `${L.info.w}px`, height: `${L.info.h}px` }"
  >
    <div class="min-w-0 flex-1 overflow-hidden">
      <span v-if="combo" class="text-amber-200">{{ t(`combo_${combo}` as TKey) }}!</span>
      <span v-else-if="myTurn" class="whitespace-nowrap rounded-md bg-white px-1.5 py-0.5 text-[13px] text-[#1d3557]">
        {{ t('yourTurn') }}<TurnSeconds v-if="deadlineAt > 0" :until="deadlineAt" />
      </span>
      <span v-else-if="thinkingSeat > 0" class="text-white/55">{{ t('thinking', { name: seatName(thinkingSeat, settings.lang) }) }}</span>
    </div>
    <div class="shrink-0 truncate text-[17px]">
      <span v-if="picked !== null" class="text-[20px] font-black text-[#7ed957]">{{ picked }}</span>
      <span v-else-if="comp.length > 0" :class="['font-black tabular-nums', ours ? 'text-[#7ed957]' : 'text-[#ff6b6b]']">
        <span v-for="(v, i) in comp" :key="i"
          ><span v-if="i > 0" class="text-white/60"> + </span><span v-if="v === null" class="text-white/70">{{ HIDDEN }}</span
          ><template v-else>{{ v }}</template></span
        >
      </span>
    </div>
    <div class="flex min-w-0 flex-1 justify-end">
      <button
        v-if="combo"
        type="button"
        class="rounded-lg border border-[#d9c24a]/70 px-2.5 py-1 text-[13px] text-white/90"
        @click="game.play({ type: 'combo', player: HUMAN, declare: false })"
      >
        {{ t('passCombo') }}
      </button>
      <span v-else class="tabular-nums text-white/85" title="tricks / points">
        {{ tally.tricks }}/{{ tally.known }}<span v-if="tally.hidden" class="text-white/60">{{ HIDDEN }}</span>
      </span>
    </div>
  </div>
</template>
