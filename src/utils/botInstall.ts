import type { AxiosError } from 'axios'
import type { Router } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useBotStore } from '@/stores/bot'
import { useUiStore } from '@/stores/ui'
import type { RiskLevel } from '@/types/api'

/**
 * 커뮤니티/추천/AI 생성 화면에서 공용으로 사용하는 내 봇 Skill 장착 헬퍼.
 * - 미로그인 시 로그인 페이지로 이동
 * - high 위험도 Skill은 커스텀 확인 모달로 확인 후 진행
 * - 봇 미등록(404) 시 /my-bot 이동 안내
 */
export async function installSkillToMyBot(
  skillId: number,
  riskLevel: RiskLevel,
  router: Router,
  currentPath?: string,
): Promise<boolean> {
  const authStore = useAuthStore()
  const uiStore = useUiStore()

  if (!authStore.isLogin) {
    await router.push({ name: 'login', query: currentPath ? { redirect: currentPath } : undefined })
    return false
  }

  if (riskLevel === 'high') {
    const confirmed = await uiStore.confirm({
      title: '고위험 스킬 장착',
      message: '강퇴·차단·역할 제거 권한이 포함된 스킬입니다. 실행 시에도 매번 승인을 거칩니다. 내 봇에 추가할까요?',
      confirmText: '추가하기',
      danger: true,
    })
    if (!confirmed) return false
  }

  const botStore = useBotStore()
  try {
    await botStore.installSkill(skillId)
    uiStore.toast('내 봇에 스킬을 장착했습니다.', 'success')
    return true
  } catch (err) {
    const axiosErr = err as AxiosError<{ detail?: string }>
    const status = axiosErr.response?.status
    if (status === 404) {
      const move = await uiStore.confirm({
        title: '등록된 봇이 없습니다',
        message: '스킬을 장착하려면 먼저 Discord 봇을 등록해야 합니다. 내 봇 페이지로 이동할까요?',
        confirmText: '이동하기',
      })
      if (move) await router.push({ name: 'my-bot' })
      return false
    }
    if (status === 409) {
      uiStore.toast('이미 내 봇에 장착된 스킬입니다.', 'info')
      return false
    }
    uiStore.toast(axiosErr.response?.data?.detail || '스킬 장착 중 오류가 발생했습니다.', 'error')
    return false
  }
}
