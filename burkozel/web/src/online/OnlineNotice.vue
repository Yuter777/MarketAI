<script setup lang="ts">
import { useT } from '../composables/useT';
import { useOnline } from '../stores/online';

/** Short message from the online lobby at the bottom of the screen. */
const t = useT();
const on = useOnline();
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 bottom-24 z-[250] flex justify-center px-4">
    <Transition name="toast">
      <div v-if="on.notice" :key="on.notice.id" class="rounded-full bg-black/80 px-4 py-2 text-center text-[14px] font-bold text-white shadow-lg">
        {{ t(on.notice.key, on.notice.params) }}
      </div>
    </Transition>
  </div>
</template>
