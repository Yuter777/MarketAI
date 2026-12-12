<script setup lang="ts">
import GoldButton from '../components/GoldButton.vue';
import Modal from '../components/Modal.vue';
import { useT } from '../composables/useT';
import { useProfile } from '../stores/profile';

/** Shown anywhere when the player reaches a new level. */
const t = useT();
const p = useProfile();
</script>

<template>
  <Modal :open="!!p.levelUp">
    <div class="flex flex-col items-center gap-2 text-center">
      <div class="text-[28px] font-black text-[#f5e04a]">{{ t('levelUpTitle') }}</div>
      <div v-if="p.levelUp" class="text-[16px] font-bold">{{ t('levelUpText', { n: p.levelUp.level, c: p.levelUp.coins }) }}</div>
      <GoldButton class="mt-2" @click="p.clearLevelUp()">{{ t('ok') }}</GoldButton>
    </div>
  </Modal>
</template>
