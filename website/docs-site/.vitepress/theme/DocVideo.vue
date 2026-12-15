<script setup lang="ts">
import { useData, withBase } from 'vitepress';

withDefaults(defineProps<{ file: string; width?: string; height?: string }>(), {
  width: '1100',
  height: '740',
});
const { page } = useData();
</script>

<template>
  <video
    class="doc-video"
    controls
    playsinline
    preload="metadata"
    :width="width"
    :height="height"
    :aria-label="page.title"
  >
    <source :src="withBase(`/videos/${file}.mp4`)" type="video/mp4" />
  </video>
</template>
