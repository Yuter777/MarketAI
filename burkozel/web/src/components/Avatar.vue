<script setup lang="ts">
import { avatarSrc } from '@core/store/profileData';
import { computed } from 'vue';

/** Round avatar picture with a gold ring, blue for a partner. */
const props = withDefaults(defineProps<{ n: number; size: number; ring?: 'gold' | 'partner' | 'none'; dim?: boolean }>(), { ring: 'gold', dim: false });
const style = computed(() => {
  const ringColor = props.ring === 'partner' ? '#5ec8ff' : props.ring === 'gold' ? '#f5e04a' : 'transparent';
  return {
    width: `${props.size}px`,
    height: `${props.size}px`,
    maxWidth: 'none',
    borderRadius: '50%',
    boxShadow: `0 0 0 ${Math.max(2, Math.round(props.size * 0.05))}px ${ringColor}, 0 3px 8px rgba(0,0,0,0.35)`,
    filter: props.dim ? 'grayscale(1) brightness(0.6)' : undefined,
    background: '#fff',
  };
});
</script>

<template>
  <img :src="avatarSrc(n)" alt="" draggable="false" :style="style" />
</template>
