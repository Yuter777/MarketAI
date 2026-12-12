<script setup lang="ts">
import type { CardBackStyle } from '@core/store/settingsData';
import { backSrc } from '@core/ui/cardArt';
import { computed } from 'vue';
import { useSettings } from '../stores/settings';
import { cardImgStyle } from './cardStyle';

const props = defineProps<{ width: number; look?: CardBackStyle }>();
const settings = useSettings();
const style = computed(() => cardImgStyle(props.width));
</script>

<template>
  <img :src="backSrc(look ?? settings.cardBack)" alt="" draggable="false" :style="style" class="select-none" />
</template>
