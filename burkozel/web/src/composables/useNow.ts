import { computed, onBeforeUnmount, onMounted, ref, type ComputedRef } from 'vue';

/** Whole seconds left until `until()` (local ms), ticking down. */
export function useSecondsLeft(until: () => number): ComputedRef<number> {
  const now = ref(Date.now());
  let id: ReturnType<typeof setInterval> | undefined;
  onMounted(() => {
    id = setInterval(() => (now.value = Date.now()), 250);
  });
  onBeforeUnmount(() => clearInterval(id));
  return computed(() => Math.max(0, Math.ceil((until() - now.value) / 1000)));
}
