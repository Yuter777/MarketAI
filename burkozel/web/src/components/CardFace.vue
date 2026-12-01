<script setup lang="ts">
import type { Card } from '@core/engine/types';
import { cardSrc } from '@core/ui/cardArt';
import { computed } from 'vue';
import { cardImgStyle } from './cardStyle';

const props = defineProps<{ card: Card; width: number }>();
const style = computed(() => cardImgStyle(props.width));
</script>

<template>
  <img :src="cardSrc(card)" alt="" draggable="false" :style="style" class="select-none" />
</template>
