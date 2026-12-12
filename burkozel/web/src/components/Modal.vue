<script setup lang="ts">
/** Centered dialog on a dimmed backdrop: a teal panel with a gold edge, or a sheet of paper. */
withDefaults(defineProps<{ open: boolean; paper?: boolean }>(), { paper: false });
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="fixed inset-0 z-[200] grid place-items-center bg-black/55 p-4">
        <div role="dialog" aria-modal="true" :class="['modal-box', paper ? 'paper w-full max-w-sm p-5' : 'panel w-full max-w-sm p-4 text-white']">
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
