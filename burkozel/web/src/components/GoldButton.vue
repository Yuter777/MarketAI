<script setup lang="ts">
withDefaults(defineProps<{ big?: boolean; disabled?: boolean }>(), { big: false, disabled: false });
const emit = defineEmits<{ click: [] }>();
</script>

<template>
  <button type="button" :disabled="disabled" :class="['btn-gold disabled:opacity-60', big ? 'btn-gold-big' : '']" @click="emit('click')">
    <slot />
  </button>
</template>
