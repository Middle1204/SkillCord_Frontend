import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { botApi } from '@/api/endpoints'
import type { BotExecutionLog, BotInfo, RecommendationItem } from '@/types/api'

export const useBotStore = defineStore('bot', () => {
  const myBot = ref<BotInfo | null>(null)
  const logs = ref<BotExecutionLog[]>([])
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
    owner_discord_id?: string
    bot_token?: string
    is_active?: boolean
  }) {
    const { data } = await botApi.upsertMyBot(payload)
    myBot.value = data
    return data
  }

  async function startBot() {
    const { data } = await botApi.startMyBot()
    myBot.value = data
    return data
  }

  async function stopBot() {
    const { data } = await botApi.stopMyBot()
    myBot.value = data
    return data
  }

  async function syncCommands() {
    const { data } = await botApi.syncMyBotCommands()
    myBot.value = data.bot
    return data.synced_commands
  }

  async function fetchLogs() {
    try {
      const { data } = await botApi.getMyBotLogs()
      logs.value = data
    } catch {
      logs.value = []
    }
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

  async function updateSkillSettings(
    installationId: number,
    payload: { command_name?: string; custom_config?: Record<string, unknown> },
  ) {
    await botApi.updateInstalledSkill(installationId, payload)
    await fetchMyBot()
  }

  async function executeSkill(
    installationId: number,
    payload: { guild_id?: string; channel_id?: string; confirmed?: boolean },
  ) {
    const { data } = await botApi.executeInstalledSkill(installationId, payload)
    await fetchLogs()
    return data
  }

  async function removeSkill(installationId: number) {
    await botApi.removeInstalledSkill(installationId)
    await fetchMyBot()
  }

  async function deleteBot() {
    await botApi.deleteMyBot()
    myBot.value = null
    logs.value = []
  }

  return {
    myBot,
    logs,
    loading,
    recommendedNext,
    installedSkills,
    fetchMyBot,
    saveBot,
    startBot,
    stopBot,
    syncCommands,
    fetchLogs,
    deleteBot,
    installSkill,
    clearRecommendedNext,
    toggleSkill,
    updateSkillSettings,
    executeSkill,
    removeSkill,
  }
})
