<script setup lang="ts">
import { useSecondsLeft } from '../composables/useNow';
import { useT } from '../composables/useT';

const props = defineProps<{ until: number }>();
const t = useT();
const s = useSecondsLeft(() => props.until);
</script>

<template>
  <div class="text-center text-[16px] font-black text-white/75">{{ t('nextRoundIn', { n: s }) }}</div>
</template>
