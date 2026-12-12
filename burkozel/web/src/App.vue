<script setup lang="ts">
import { preloadCards } from '@core/ui/cardArt';
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useT } from './composables/useT';
import GameScreen from './screens/GameScreen.vue';
import HomeScreen from './screens/HomeScreen.vue';
import LevelUpDialog from './screens/LevelUpDialog.vue';
import NewGameScreen from './screens/NewGameScreen.vue';
import OnlineScreen from './screens/OnlineScreen.vue';
import ProfileScreen from './screens/ProfileScreen.vue';
import RoomScreen from './screens/RoomScreen.vue';
import RulesScreen from './screens/RulesScreen.vue';
import SettingsScreen from './screens/SettingsScreen.vue';
import { flushSave, useGame } from './stores/game';
import { useOnline } from './stores/online';

const t = useT();
const game = useGame();
const online = useOnline();

/** Esc / browser back: in game → "leave?" dialog, in a waiting room → leave it, on a sub-screen → home. */
function handleBack(): void {
  if (game.screen === 'game') game.setExitDialog(!game.exitDialog);
  else if (game.screen === 'room') void online.leaveRoom();
  else if (game.screen !== 'home') game.setScreen('home');
}

const landscapePhone = ref(false);
const measure = () => (landscapePhone.value = window.innerWidth > window.innerHeight && window.innerHeight < 500);
const onKey = (e: KeyboardEvent) => e.key === 'Escape' && handleBack();
// write the game right away when the tab is hidden (it may be closed after that)
const onHide = () => document.visibilityState === 'hidden' && flushSave();

onMounted(() => {
  preloadCards();
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', flushSave);
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', measure);
  window.removeEventListener('keydown', onKey);
  document.removeEventListener('visibilitychange', onHide);
  window.removeEventListener('pagehide', flushSave);
});
</script>

<template>
  <HomeScreen v-if="game.screen === 'home'" />
  <NewGameScreen v-else-if="game.screen === 'newGame'" />
  <ProfileScreen v-else-if="game.screen === 'profile'" />
  <SettingsScreen v-else-if="game.screen === 'settings'" />
  <RulesScreen v-else-if="game.screen === 'rules'" />
  <GameScreen v-else-if="game.screen === 'game'" />
  <OnlineScreen v-else-if="game.screen === 'online'" />
  <RoomScreen v-else-if="game.screen === 'room'" />
  <LevelUpDialog />
  <div v-if="landscapePhone" class="fixed inset-0 z-[300] grid place-items-center bg-[#2b4f7c] p-6 text-center text-white">
    <div>
      <div class="mx-auto mb-3 h-14 w-9 rounded-md border-4 border-[#f5e04a]" />
      <div class="text-lg font-black">{{ t('rotate') }}</div>
    </div>
  </div>
</template>
