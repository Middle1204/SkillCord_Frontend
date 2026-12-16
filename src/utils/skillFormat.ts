export interface ParsedSkillDescription {
  body: string
  tags: string[]
}

/**
 * 820건 실데이터의 description 마지막 줄 `\n#태그1 #태그2`와
 * Skill.tags 필드를 합쳐 본문과 중복 없는 태그 목록으로 분리합니다.
 */
export function parseSkillDescription(
  rawDescription: string,
  explicitTags: string[] = [],
): ParsedSkillDescription {
  const lines = (rawDescription || '').split('\n')
  const inlineTags: string[] = []

  if (lines.length > 1) {
    const lastLine = lines[lines.length - 1].trim()
    if (lastLine.startsWith('#')) {
      lines.pop()
      for (const token of lastLine.split(/\s+/)) {
        const cleaned = token.replace(/^#+/, '').trim()
        if (cleaned) inlineTags.push(cleaned)
      }
    }
  }

  const mergedTags = Array.from(new Set([...explicitTags, ...inlineTags]))
  return {
    body: lines.join('\n').trim(),
    tags: mergedTags,
  }
}

export function formatDate(isoString: string): string {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
