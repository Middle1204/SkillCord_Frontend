<template>
  <div class="app-shell">
    <Navbar />
    <main class="main-container">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router'
import Navbar from '@/components/Navbar.vue'
</script>

<style scoped>
.main-container {
  max-width: 1160px;
  margin: 0 auto;
  padding: 24px 16px 64px;
}
</style>
