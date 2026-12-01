<script setup lang="ts">
import { useGame, type Screen } from '../stores/game';
import Icon from './Icon.vue';
import TableBackground from './TableBackground.vue';

/** Full-screen page on the table cloth with a centred title and a back arrow. */
withDefaults(defineProps<{ title: string; back?: Screen }>(), { back: 'home' });
const game = useGame();
</script>

<template>
  <div class="fixed inset-0 flex flex-col text-white">
    <TableBackground />
    <header class="pt-safe relative z-10 shrink-0 px-3 pb-2">
      <div class="relative flex h-12 items-center justify-center">
        <button type="button" class="btn-ghost absolute left-0" aria-label="back" @click="game.setScreen(back)">
          <Icon name="back" :size="22" />
        </button>
        <h1 class="text-[21px] font-black tracking-wide drop-shadow">{{ title }}</h1>
        <slot name="right" />
      </div>
    </header>
    <main class="pb-safe relative z-10 min-h-0 flex-1 overflow-y-auto px-3">
      <div class="mx-auto w-full max-w-[520px]">
        <slot />
      </div>
    </main>
  </div>
</template>
