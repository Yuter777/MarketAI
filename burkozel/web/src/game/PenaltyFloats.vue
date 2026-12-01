<script setup lang="ts">
import type { GameState } from '@core/engine/types';
import type { TableLayout } from '@core/ui/geometry';
import { computed } from 'vue';

/** "+4", "+6" rising from each player's penalty number at the end of a round. */
const props = defineProps<{ g: GameState; L: TableLayout }>();
const floats = computed(() => {
  const { g, L } = props;
  const r = g.roundResult;
  if (!r || (g.phase !== 'roundEnd' && g.phase !== 'gameOver')) return [];
  const out: { key: string; n: number; x: number; y: number }[] = [];
  for (const team of r.activeTeams) {
    if (r.penalties[team] <= 0) continue;
    for (const m of g.teams[team].members) {
      const p = L.seats[m]?.penalty ?? L.humanPenalty;
      out.push({ key: `${r.round}-${m}`, n: r.penalties[team], x: p.x + L.avatar * 0.32, y: p.y - 34 });
    }
  }
  return out;
});
</script>

<template>
  <div v-if="floats.length" class="pointer-events-none absolute inset-0 z-[65]">
    <div
      v-for="f in floats"
      :key="f.key"
      class="table-writing anim-penalty-float absolute text-[34px]"
      :style="{ left: `${f.x}px`, top: `${f.y}px`, color: 'rgba(255,255,255,0.85)' }"
    >
      +{{ f.n }}
    </div>
  </div>
</template>
