import { computeLayout, readInsets, type TableLayout } from '@core/ui/geometry';
import { onBeforeUnmount, onMounted, shallowRef, watch, type Ref } from 'vue';

/** Table geometry for the window size and safe area; only a real change produces a new layout. */
export function useTableLayout(numSeats: () => number): Readonly<Ref<TableLayout>> {
  let key = '';
  const calc = (): TableLayout | null => {
    const ins = readInsets();
    const n = numSeats();
    const next = `${n}:${window.innerWidth}x${window.innerHeight}:${ins.top}:${ins.bottom}`;
    if (next === key) return null;
    key = next;
    return computeLayout(window.innerWidth, window.innerHeight, n, ins.top, ins.bottom);
  };
  const layout = shallowRef<TableLayout>(calc()!);
  const update = () => {
    const next = calc();
    if (next) layout.value = next;
  };
  let timer: ReturnType<typeof setInterval> | undefined;
  onMounted(() => {
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    timer = setInterval(update, 1500); // safe-area values can arrive after start-up
  });
  onBeforeUnmount(() => {
    window.removeEventListener('resize', update);
    window.removeEventListener('orientationchange', update);
    clearInterval(timer);
  });
  watch(numSeats, update);
  return layout;
}
