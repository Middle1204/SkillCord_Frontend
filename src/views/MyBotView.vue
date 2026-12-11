<template>
  <section class="page">
    <h1>내 봇 관리 & 장착 Skill 보드</h1>

    <form class="bot-form" @submit.prevent="handleSaveBot">
      <h2>내 Discord 봇 연결 설정</h2>
      <label>
        봇 이름
        <input v-model="botName" type="text" placeholder="예: MyServerHelper" required />
      </label>
      <label>
        Discord 서버(Guild) ID
        <input v-model="guildId" type="text" placeholder="선택 입력" />
      </label>
      <label>
        Discord Bot Token (서버에 Fernet 암호화 저장 · 재조회 불가)
        <input v-model="botToken" type="password" placeholder="새 토큰 입력 또는 변경 시 입력" />
      </label>
      <p v-if="botStore.myBot?.has_token" class="token-status">
        등록된 토큰: {{ botStore.myBot.token_preview }} (상태: {{ botStore.myBot.connection_status }})
      </p>
      <button type="submit">봇 정보 저장</button>
    </form>

    <div class="board">
      <h2>장착된 Skill 목록 ({{ botStore.installedSkills.length }})</h2>
      <p v-if="!botStore.installedSkills.length">아직 장착된 Skill이 없습니다. 마켓에서 추가해 보세요.</p>
      <div v-for="item in botStore.installedSkills" :key="item.id" class="installed-item">
        <div>
          <strong>{{ item.skill.name }}</strong>
          <RiskBadge :level="item.skill.risk_level" />
          <p>{{ item.skill.description }}</p>
        </div>
        <div class="item-actions">
          <button type="button" @click="botStore.toggleSkill(item.id, !item.is_enabled)">
            {{ item.is_enabled ? '활성화됨 (끄기)' : '비활성화됨 (켜기)' }}
          </button>
          <button type="button" class="btn-danger" @click="botStore.removeSkill(item.id)">제거</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import RiskBadge from '@/components/RiskBadge.vue'
import { useBotStore } from '@/stores/bot'

const botStore = useBotStore()
const botName = ref('')
const guildId = ref('')
const botToken = ref('')

onMounted(async () => {
  await botStore.fetchMyBot()
  if (botStore.myBot) {
    botName.value = botStore.myBot.name
    guildId.value = botStore.myBot.guild_id ?? ''
  }
})

async function handleSaveBot() {
  await botStore.saveBot({
    name: botName.value,
    guild_id: guildId.value || undefined,
    bot_token: botToken.value || undefined,
  })
  botToken.value = ''
  window.alert('봇 정보가 안전하게 저장되었습니다.')
}
</script>

<style scoped>
.bot-form,
.board {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 20px;
}
.bot-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 14px;
}
input {
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
}
.token-status {
  font-size: 13px;
  color: #0d9488;
}
.installed-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid #f1f5f9;
  padding: 12px 0;
  gap: 12px;
}
.item-actions {
  display: flex;
  gap: 8px;
}
.btn-danger {
  background: #fee2e2;
  color: #991b1b;
  border: none;
  padding: 6px 10px;
  border-radius: 6px;
}
</style>
