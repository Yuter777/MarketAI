<script setup lang="ts">
import type { GameState } from '@core/engine/types';
import { HUMAN } from '@core/ui/game/logic';
import GoldButton from '../components/GoldButton.vue';
import Modal from '../components/Modal.vue';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';

defineProps<{ g: GameState }>();
const t = useT();
const game = useGame();
</script>

<template>
  <Modal :open="g.phase === 'redeal' && g.turn === HUMAN && game.intro === 'done'">
    <div class="mb-1 text-lg font-black text-[#f5e04a]">{{ t('rowRedeal') }}</div>
    <p class="mb-4">{{ t('redealQuestion') }}</p>
    <div class="flex justify-end gap-2">
      <GoldButton @click="game.play({ type: 'redeal', player: HUMAN, redeal: false })">{{ t('no') }}</GoldButton>
      <GoldButton @click="game.play({ type: 'redeal', player: HUMAN, redeal: true })">{{ t('yes') }}</GoldButton>
    </div>
  </Modal>
</template>
