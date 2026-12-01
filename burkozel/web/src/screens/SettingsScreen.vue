<script setup lang="ts">
import { LANGS, type Lang } from '@core/i18n/dicts';
import type { CardBackStyle, CollectMode, TableChoice } from '@core/store/settingsData';
import { TABLES } from '@core/ui/theme';
import CardBack from '../components/CardBack.vue';
import ScreenShell from '../components/ScreenShell.vue';
import { useT } from '../composables/useT';
import { useSettings } from '../stores/settings';
import SettingsRow from './SettingsRow.vue';

/** Look & feel only: language, table, card back, collecting tricks, sound. */
const t = useT();
const s = useSettings();
const LANG_NAMES: Record<Lang, string> = { uz: "O'zbek", ru: 'Русский', en: 'English' };
const TABLE_CHOICES: TableChoice[] = ['random', 1, 2, 3, 4];
const BACKS: CardBackStyle[] = ['blue', 'red'];
const COLLECT: CollectMode[] = ['auto', 'tap'];
const ON_OFF = [true, false];
</script>

<template>
  <ScreenShell :title="t('settingsTitle')">
    <div class="rounded-3xl bg-black/30 px-4 py-2 shadow-xl ring-1 ring-white/10">
      <SettingsRow :label="t('language')" :value="s.lang" :options="LANGS" @change="(v: Lang) => s.set('lang', v)">{{ LANG_NAMES[s.lang] }}</SettingsRow>
      <SettingsRow :label="t('rowTable')" :value="s.table" :options="TABLE_CHOICES" @change="(v: TableChoice) => s.set('table', v)">
        <template v-if="s.table === 'random'">{{ t('random') }}</template>
        <span v-else class="flex items-center gap-2">
          <span class="inline-block h-4 w-6 rounded ring-1 ring-white/40" :style="{ background: TABLES[s.table] }" />#{{ s.table }}
        </span>
      </SettingsRow>
      <SettingsRow :label="t('rowBack')" :value="s.cardBack" :options="BACKS" @change="(v: CardBackStyle) => s.set('cardBack', v)">
        <span class="flex items-center gap-2">
          <CardBack :width="16" :look="s.cardBack" />
          {{ t(s.cardBack === 'blue' ? 'backBlue' : 'backRed') }}
        </span>
      </SettingsRow>
      <SettingsRow :label="t('rowCollect')" :value="s.collect" :options="COLLECT" @change="(v: CollectMode) => s.set('collect', v)">
        {{ t(s.collect === 'tap' ? 'collectTap' : 'collectAuto') }}
      </SettingsRow>
      <SettingsRow :label="t('sound')" :value="s.sound" :options="ON_OFF" @change="(v: boolean) => s.set('sound', v)">{{ s.sound ? t('yes') : t('no') }}</SettingsRow>
    </div>
  </ScreenShell>
</template>
