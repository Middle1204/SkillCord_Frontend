<template>
  <div class="app-shell">
    <Navbar />
    <main class="main-container">
      <RouterView v-slot="{ Component }">
        <Transition name="page-fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
    <ToastContainer />
    <ConfirmModal />
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router'
import ConfirmModal from '@/components/ConfirmModal.vue'
import Navbar from '@/components/Navbar.vue'
import ToastContainer from '@/components/ToastContainer.vue'
</script>

<style scoped>
.app-shell {
  min-height: 100vh;
}

.main-container {
  max-width: 1140px;
  margin: 0 auto;
  padding: 28px 20px 72px;
}
</style>
