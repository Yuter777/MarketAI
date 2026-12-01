<script setup lang="ts">
import { computed } from 'vue';
import Icon from '../components/Icon.vue';
import { useT } from '../composables/useT';
import { useOnline, type OnlineMode } from '../stores/online';
import { useSettings } from '../stores/settings';
import RoomList from './RoomList.vue';

const t = useT();
const on = useOnline();
const settings = useSettings();
const open = computed(() => on.rooms.filter((r) => !r.private));
</script>

<template>
  <div>
    <div class="px-2 pb-3 pt-1">
      <button type="button" :disabled="on.busy" class="btn-gold btn-gold-big flex w-full items-center justify-center gap-2 disabled:opacity-60" @click="on.quick(settings.mode as OnlineMode)">
        <Icon name="play" :size="18" /> {{ t('quickGame') }}
      </button>
    </div>
    <RoomList :rooms="open" :empty="t('noRooms')" @pick="(r) => on.joinRoom(r.id)" />
  </div>
</template>
