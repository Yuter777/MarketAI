<script setup lang="ts">
import Modal from '../components/Modal.vue';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';
import { useSettings } from '../stores/settings';

/** First game only: a paper note with the two-step control. */
const t = useT();
const game = useGame();
const settings = useSettings();
</script>

<template>
  <Modal :open="!settings.hintSeen && game.intro === 'done'" paper>
    <button type="button" class="block w-full text-left" @click="settings.set('hintSeen', true)">
      <div class="mb-3 text-center text-xl font-black">{{ t('hintTitle') }}</div>
      <p class="mb-2 text-[16px] font-bold leading-snug">{{ t('hint1') }}</p>
      <p class="mb-2 text-[16px] font-bold leading-snug">{{ t('hint2') }}</p>
      <p class="text-[14px] leading-snug opacity-80">{{ t('hint3') }}</p>
    </button>
  </Modal>
</template>
