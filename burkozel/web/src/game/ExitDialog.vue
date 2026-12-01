<script setup lang="ts">
import GoldButton from '../components/GoldButton.vue';
import Modal from '../components/Modal.vue';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';

const t = useT();
const game = useGame();
</script>

<template>
  <Modal :open="game.exitDialog">
    <div class="mb-1 text-lg font-black text-[#f5e04a]">{{ t('exitQuestion') }}</div>
    <p class="mb-4 text-sm text-white/75">{{ t(game.online ? 'exitNoteOnline' : 'exitNote') }}</p>
    <div class="flex justify-end gap-2">
      <GoldButton @click="game.setExitDialog(false)">{{ t('no') }}</GoldButton>
      <GoldButton @click="game.leaveToMenu()">{{ t('yes') }}</GoldButton>
    </div>
  </Modal>
</template>
