<script setup lang="ts">
import type { TableId } from '@core/store/settingsData';
import { CLOTH_BG, NOISE_BG, TABLES } from '@core/ui/theme';
import { computed } from 'vue';
import { useSettings } from '../stores/settings';

/** The table cloth behind a screen: the game's own table, or the one chosen in the settings. */
const props = defineProps<{ table?: TableId }>();
const settings = useSettings();
const bg = computed(() => TABLES[props.table ?? (settings.table === 'random' ? 1 : settings.table)]);
</script>

<template>
  <div class="pointer-events-none absolute inset-0" :style="{ background: bg }">
    <div class="absolute inset-0" :style="{ backgroundImage: `${NOISE_BG}, ${CLOTH_BG}` }" />
  </div>
</template>
