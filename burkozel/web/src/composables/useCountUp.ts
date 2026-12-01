import { onBeforeUnmount, ref, watch, type Ref } from 'vue';

/** A number that counts up/down to `value()` (penalty totals) after a short delay. */
export function useCountUp(value: () => number, delayMs = 900, durationMs = 700): Ref<number> {
  const shown = ref(value());
  let from = value();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let raf = 0;
  const stop = () => {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
  };
  watch(value, (to) => {
    if (to === from) return;
    stop();
    const start = shown.value;
    from = to;
    timer = setTimeout(
      () => {
        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / durationMs);
          shown.value = Math.round(start + (to - start) * k);
          if (k < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      to > start ? delayMs : 0,
    );
  });
  onBeforeUnmount(stop);
  return shown;
}
