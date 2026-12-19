import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { botApi } from '@/api/endpoints'
import type { BotInfo, RecommendationItem } from '@/types/api'

export const useBotStore = defineStore('bot', () => {
  const myBot = ref<BotInfo | null>(null)
  const loading = ref(false)
  const recommendedNext = ref<RecommendationItem[]>([])

  const installedSkills = computed(() => myBot.value?.skill_installations ?? [])

  async function fetchMyBot() {
    loading.value = true
    try {
      const { data } = await botApi.getMyBot()
      myBot.value = data
    } catch {
      myBot.value = null
    } finally {
      loading.value = false
    }
  }

  async function saveBot(payload: {
    name: string
    guild_id?: string
    bot_token?: string
    is_active?: boolean
  }) {
    const { data } = await botApi.upsertMyBot(payload)
    myBot.value = data
    return data
  }

  async function installSkill(skillId: number, customConfig?: Record<string, unknown>) {
    const { data } = await botApi.installSkill(skillId, customConfig)
    recommendedNext.value = data.recommended_next ?? []
    await fetchMyBot()
    return data
  }

  function clearRecommendedNext() {
    recommendedNext.value = []
  }

  async function toggleSkill(installationId: number, isEnabled: boolean) {
    await botApi.updateInstalledSkill(installationId, { is_enabled: isEnabled })
    await fetchMyBot()
  }

  async function removeSkill(installationId: number) {
    await botApi.removeInstalledSkill(installationId)
    await fetchMyBot()
  }

  async function deleteBot() {
    await botApi.deleteMyBot()
    myBot.value = null
  }

  return {
    myBot,
    loading,
    recommendedNext,
    installedSkills,
    fetchMyBot,
    saveBot,
    deleteBot,
    installSkill,
    clearRecommendedNext,
    toggleSkill,
    removeSkill,
  }
})
