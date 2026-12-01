<script setup lang="ts">
import { seatIdentity } from '@core/online/identity';
import { BOT_AVATARS } from '@core/store/profileData';
import { computed } from 'vue';
import { useProfile } from '../stores/profile';
import Avatar from './Avatar.vue';

/** The avatar for a seat: the human's chosen one, an online player's own, or the computer player's. */
const props = defineProps<{ seat: number; size: number; ring?: 'gold' | 'partner' | 'none'; dim?: boolean }>();
const profile = useProfile();
const n = computed(() => (props.seat === 0 ? profile.avatar : (seatIdentity(props.seat)?.avatar ?? BOT_AVATARS[props.seat] ?? 1)));
</script>

<template>
  <Avatar :n="n" :size="size" :ring="ring ?? 'gold'" :dim="dim ?? false" />
</template>
