<script setup lang="ts">
import { computed, ref } from 'vue';
import GoldButton from '../components/GoldButton.vue';
import Modal from '../components/Modal.vue';
import { useT } from '../composables/useT';
import { useOnline, type RoomRow } from '../stores/online';
import RoomList from './RoomList.vue';

const t = useT();
const on = useOnline();
const rooms = computed(() => on.rooms.filter((r) => r.private));
const pick = ref<RoomRow | null>(null);
const pw = ref('');
const choose = (r: RoomRow) => {
  pick.value = r;
  pw.value = '';
};
const join = async () => {
  if (pick.value && (await on.joinRoom(pick.value.id, pw.value))) pick.value = null;
};
</script>

<template>
  <div>
    <RoomList :rooms="rooms" :empty="t('noPrivate')" locked @pick="choose" />
    <Modal :open="!!pick">
      <div class="mb-3 text-lg font-black text-[#f5e04a]">{{ t('enterPassword') }}</div>
      <input
        v-model="pw"
        class="mb-4 w-full rounded-xl bg-white px-3 py-2.5 text-[16px] font-bold text-[#1d3557] outline-none"
        type="text"
        autofocus
        :placeholder="t('passwordPh')"
        @keydown.enter="join"
      />
      <div class="flex justify-end gap-2">
        <GoldButton @click="pick = null">{{ t('cancel') }}</GoldButton>
        <GoldButton :disabled="on.busy" @click="join">{{ t('joinBtn') }}</GoldButton>
      </div>
    </Modal>
  </div>
</template>
