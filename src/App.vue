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

<style>
* {
  box-sizing: border-box;
}
body {
  margin: 0;
  font-family: 'Pretendard', 'Malgun Gothic', system-ui, -apple-system, sans-serif;
  background-color: #f8fafc;
  color: #0f172a;
}
.main-container {
  max-width: 1120px;
  margin: 0 auto;
  padding: 24px 16px 48px;
}
</style>
