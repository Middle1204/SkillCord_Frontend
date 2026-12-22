<template>
  <div class="skill-grid" aria-busy="true" aria-label="스킬 목록 불러오는 중">
    <div v-for="n in count" :key="n" class="card skeleton-card">
      <div class="skel-row">
        <div class="skeleton-line" style="width: 72px; height: 14px" />
        <div class="skeleton-line" style="width: 54px; height: 20px; border-radius: 999px" />
      </div>
      <div class="skeleton-line" style="width: 65%; height: 18px" />
      <div class="skeleton-line" style="width: 100%; height: 13px" />
      <div class="skeleton-line" style="width: 82%; height: 13px" />
      <div class="skel-tags">
        <div class="skeleton-line" style="width: 48px; height: 20px" />
        <div class="skeleton-line" style="width: 56px; height: 20px" />
      </div>
      <div class="skel-footer">
        <div class="skeleton-line" style="width: 110px; height: 12px" />
        <div class="skeleton-line" style="width: 58px; height: 12px" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ count?: number }>(), { count: 6 })
</script>

<style scoped>
.skeleton-card {
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 18px;
}
.skel-row,
.skel-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.skel-tags {
  display: flex;
  gap: 6px;
}
.skel-footer {
  margin-top: 6px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}
</style>
