import type { AxiosError } from 'axios'
import type { Router } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useBotStore } from '@/stores/bot'
import type { RiskLevel } from '@/types/api'

/**
 * 커뮤니티/추천/AI 생성 화면에서 공용으로 사용하는 내 봇 Skill 장착 헬퍼.
 * - 미로그인 시 로그인 페이지로 이동
 * - high 위험도 Skill은 사용자 확인 후 진행
 * - 봇 미등록(404) 시 /my-bot 이동 안내
 */
export async function installSkillToMyBot(
  skillId: number,
  riskLevel: RiskLevel,
  router: Router,
  currentPath?: string,
): Promise<boolean> {
  const authStore = useAuthStore()
  if (!authStore.isLogin) {
    await router.push({ name: 'login', query: currentPath ? { redirect: currentPath } : undefined })
    return false
  }

  if (riskLevel === 'high') {
    const confirmed = window.confirm(
      '고위험(강퇴·차단·역할제거) 권한이 포함된 Skill입니다. 내 봇에 추가할까요?',
    )
    if (!confirmed) return false
  }

  const botStore = useBotStore()
  try {
    await botStore.installSkill(skillId)
    window.alert('내 봇에 Skill이 장착되었습니다.')
    return true
  } catch (err) {
    const axiosErr = err as AxiosError<{ detail?: string }>
    const status = axiosErr.response?.status
    if (status === 404) {
      const move = window.confirm(
        '아직 등록된 내 봇이 없습니다. 내 봇 등록 페이지로 이동할까요?',
      )
      if (move) await router.push({ name: 'my-bot' })
      return false
    }
    if (status === 409) {
      window.alert('이미 내 봇에 장착된 Skill입니다.')
      return false
    }
    window.alert(axiosErr.response?.data?.detail || 'Skill 장착 중 오류가 발생했습니다.')
    return false
  }
}
