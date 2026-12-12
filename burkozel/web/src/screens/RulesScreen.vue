<script setup lang="ts">
import { RULES_TEXT } from '@core/ui/rulesText';
import GoldButton from '../components/GoldButton.vue';
import { useT } from '../composables/useT';
import { useGame } from '../stores/game';
import { useSettings } from '../stores/settings';

const t = useT();
const settings = useSettings();
const game = useGame();
/** "**bold**" marks the words shown in red. */
const parts = (text: string) => text.split('**').map((p, i) => ({ p, bold: i % 2 === 1 }));
</script>

<template>
  <div class="fixed inset-0 flex flex-col bg-[#1565c0] text-white">
    <div class="pt-safe min-h-0 flex-1 overflow-y-auto px-5 pb-4">
      <div class="mx-auto max-w-[560px] space-y-4">
        <section v-for="[title, paras] in RULES_TEXT[settings.lang]" :key="title">
          <h2 class="mb-1 text-[17px] font-black tracking-wide text-[#f5e04a]">{{ title }}</h2>
          <p v-for="(para, i) in paras" :key="i" class="mb-1.5 text-[16px] leading-snug">
            <template v-for="(part, j) in parts(para)" :key="j">
              <strong v-if="part.bold" class="font-black text-[#ff6b6b] [text-shadow:0_1px_2px_rgba(0,0,0,0.45)]">{{ part.p }}</strong>
              <template v-else>{{ part.p }}</template>
            </template>
          </p>
        </section>
      </div>
    </div>
    <div class="pb-safe flex shrink-0 justify-center bg-[#0f4f9c] px-4 pt-3">
      <GoldButton class="min-w-[180px]" @click="game.setScreen('home')">{{ t('back') }}</GoldButton>
    </div>
  </div>
</template>
