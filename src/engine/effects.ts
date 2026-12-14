/** 選項必須可序列化，拍攝及重返鏡位才有一致結果。 */
export interface Effects {
  ao: boolean
  bloom: boolean
  beams: boolean
  soft: boolean
  environment: boolean
}
export const originalEffects: Effects = {
  ao: false,
  bloom: false,
  beams: false,
  soft: false,
  environment: true,
}
export const richEffects: Effects = { ao: true, bloom: true, beams: true, soft: true, environment: true }
export const effectLabels: Record<keyof Effects, string> = {
  ao: '環境光遮蔽',
  bloom: '高光暈染',
  beams: '空氣光束',
  soft: '柔化陰影',
  environment: '環境照明',
}
export function readEffects(s: unknown, fallback = originalEffects): Effects {
  const v = (s && typeof s === 'object' ? s : {}) as Partial<Effects>
  const result = { ...fallback }
  for (const key of Object.keys(effectLabels) as (keyof Effects)[]) {
    if (typeof v[key] === 'boolean') result[key] = v[key]
  }
  return result
}
export const effectRadius = (width: number, height: number) =>
  Math.min(40, Math.max(3, Math.min(width, height) * 0.025))
export function effectBorder(blur: number, effects: Effects, width: number, height: number) {
  const radius = Math.max(blur, effects.bloom || effects.ao ? effectRadius(width, height) : 0)
  return radius > 0 ? Math.ceil(radius) + 2 : 0
}
