<template>
  <section class="page">
    <h1>Skill 마켓 탐색</h1>
    <form class="filter-bar" @submit.prevent="fetchSkills">
      <input v-model="keyword" type="text" placeholder="Skill 이름·설명 검색" />
      <select v-model="selectedCategory">
        <option value="">전체 카테고리</option>
        <option v-for="cat in categories" :key="cat.id" :value="cat.slug">{{ cat.name }}</option>
      </select>
      <select v-model="ordering">
        <option value="-created_at">최신순</option>
        <option value="-use_count">장착순</option>
        <option value="-avg_rating">평점순</option>
      </select>
      <button type="submit">검색</button>
    </form>

    <p v-if="loading">불러오는 중...</p>
    <div v-else class="grid">
      <SkillCard v-for="skill in skills" :key="skill.id" :skill="skill" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { skillApi } from '@/api/endpoints'
import SkillCard from '@/components/SkillCard.vue'
import type { Category, SkillSummary } from '@/types/api'

const skills = ref<SkillSummary[]>([])
const categories = ref<Category[]>([])
const keyword = ref('')
const selectedCategory = ref('')
const ordering = ref('-created_at')
const loading = ref(false)

async function fetchSkills() {
  loading.value = true
  try {
    const params: Record<string, string> = { ordering: ordering.value }
    if (keyword.value) params.q = keyword.value
    if (selectedCategory.value) params.category = selectedCategory.value
    const { data } = await skillApi.getSkills(params)
    skills.value = data.results
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    const { data } = await skillApi.getCategories()
    categories.value = data
  } catch {
    categories.value = []
  }
  await fetchSkills()
})
</script>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 24px;
}
input,
select,
button {
  padding: 8px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
}
button {
  background: #4f46e5;
  color: #fff;
  border-color: #4f46e5;
  cursor: pointer;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
</style>
