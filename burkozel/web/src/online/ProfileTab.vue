<script setup lang="ts">
import { computed, ref } from 'vue';
import Avatar from '../components/Avatar.vue';
import Coin from '../components/Coin.vue';
import GoldButton from '../components/GoldButton.vue';
import { useT } from '../composables/useT';
import { useOnline } from '../stores/online';
import { useProfile } from '../stores/profile';
import { longNum } from './format';

/** Online profile: name, coins and the daily gift, linking an e-mail, signing in elsewhere. */
const t = useT();
const p = useProfile();
const on = useOnline();
const name = ref(p.name);
const email = ref('');
const pw = ref('');
const lEmail = ref('');
const lPw = ref('');
const giftToday = computed(() => on.profile?.last_gift === new Date().toISOString().slice(0, 10));
const saveName = () => {
  p.setName(name.value.trim());
  void on.syncProfile();
};
const link = async () => {
  if (await on.link(email.value, pw.value)) pw.value = '';
};
</script>

<template>
  <div class="px-2">
    <div class="mb-4 flex items-center gap-3 rounded-2xl bg-black/20 p-3">
      <Avatar :n="p.avatar" :size="64" />
      <div class="min-w-0 flex-1">
        <input
          v-model="name"
          class="w-full rounded-lg bg-white/90 px-2 py-1.5 text-[17px] font-black text-[#1d3557] outline-none"
          maxlength="24"
          :placeholder="t('yourName')"
          @blur="saveName"
          @keydown.enter="($event.target as HTMLInputElement).blur()"
        />
        <div class="mt-1.5 text-[13px] font-bold text-white/75">{{ t('onlineStats', { g: on.profile?.games ?? 0, w: on.profile?.wins ?? 0 }) }}</div>
      </div>
    </div>
    <div class="mb-4 flex items-center justify-between rounded-2xl bg-black/20 px-4 py-3">
      <span class="flex items-center gap-2 text-[26px] font-black tabular-nums"><Coin :size="26" /> {{ longNum(on.profile?.coins ?? 0) }}</span>
      <button type="button" :disabled="giftToday || on.busy" class="btn-gold px-4 disabled:opacity-50" @click="on.gift()">{{ t('dailyGift') }}</button>
    </div>
    <p v-if="giftToday" class="-mt-2 mb-4 text-center text-[13px] font-bold text-white/65">{{ t('giftTaken') }}</p>

    <h3 class="mb-2 text-[17px] font-black text-[#f5e04a]">{{ t('accountTitle') }}</h3>
    <div v-if="on.email" class="mb-4 flex items-center justify-between gap-2 rounded-2xl bg-black/20 px-4 py-3">
      <span class="min-w-0 truncate text-[15px] font-bold">{{ t('linked', { email: on.email }) }}</span>
      <button type="button" class="shrink-0 rounded-lg border border-white/40 px-3 py-1.5 text-[13px] font-bold" @click="on.logout()">{{ t('logoutBtn') }}</button>
    </div>
    <template v-else>
      <form class="mb-4 flex flex-col gap-2 rounded-2xl bg-black/20 p-3" @submit.prevent="link">
        <p class="text-[13px] font-bold leading-snug text-white/80">{{ t('guestNote') }}</p>
        <input v-model="email" class="field" type="email" autocomplete="email" autocapitalize="off" :placeholder="t('emailPh')" />
        <input v-model="pw" class="field" type="password" autocomplete="new-password" :placeholder="t('passwordMinPh')" />
        <GoldButton :disabled="on.busy" @click="link">{{ t('linkBtn') }}</GoldButton>
      </form>
      <form class="mb-6 flex flex-col gap-2 rounded-2xl bg-black/20 p-3" @submit.prevent="on.login(lEmail, lPw)">
        <h4 class="text-[15px] font-black">{{ t('loginTitle') }}</h4>
        <p class="text-[12px] font-bold text-white/65">{{ t('loginNote') }}</p>
        <input v-model="lEmail" class="field" type="email" autocomplete="username" autocapitalize="off" :placeholder="t('emailPh')" />
        <input v-model="lPw" class="field" type="password" autocomplete="current-password" :placeholder="t('passwordPh')" />
        <GoldButton :disabled="on.busy" @click="on.login(lEmail, lPw)">{{ t('loginBtn') }}</GoldButton>
      </form>
    </template>
  </div>
</template>

<style scoped>
.field {
  width: 100%;
  border-radius: 0.75rem;
  background: #fff;
  padding: 0.625rem 0.75rem;
  font-size: 16px;
  font-weight: 700;
  color: #1d3557;
  outline: none;
}
</style>
