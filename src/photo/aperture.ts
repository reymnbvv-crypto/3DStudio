/** 成對的圓盤取樣讓鏡頭位移的平均保持零。只使用現有的超採樣次數。 */
export function lensOffset(
  index: number,
  samples: number,
  focus: number,
  pixelFocal: number,
  radius: number,
) {
  if (samples < 2 || radius <= 0 || pixelFocal <= 0) return { x: 0, y: 0, left: 0, top: 0 }
  const pair = Math.floor(index / 2)
  const angle = pair * (samples === 4 ? Math.PI / 2 : 2.399963229728653) + 0.453
  const r = radius * Math.sqrt(samples === 4 ? 0.5 : (2 * pair + 1) / samples) * (index % 2 ? -1 : 1)
  const u = Math.cos(angle) * r,
    v = Math.sin(angle) * r
  // 物鏡平移後以偏軸投影抵消焦平面位移。影像像素的 Y 軸向下。
  return { x: (u * focus) / pixelFocal, y: (v * focus) / pixelFocal, left: -u, top: v }
}
/**
 * 少量樣本覆蓋整個光圈會造成散景重影。每次偏移再以局部深度濾波補足樣本間隙，
 * 兩者的半徑平方和維持不變。將實體位移限制在 9 公分內，避免遠焦時相機穿牆。
 */
export function apertureSpread(radius: number, samples: number, focus: number, pixelFocal: number) {
  if (samples < 2 || radius <= 0) return { shift: 0, filter: 1 }
  const kernel = Math.min(0.82, 1.53 / Math.sqrt(samples))
  const shift = Math.min((0.09 * pixelFocal) / focus, radius * Math.sqrt(1 - kernel * kernel))
  return { shift, filter: Math.sqrt(Math.max(0, 1 - (shift / radius) ** 2)) }
}

export interface Probe {
  area: number
  ms: number
}
export function estimateSeconds(first: Probe, second: Probe, area: number, passes: number) {
  const large = first.area > second.area ? first : second
  const small = first.area > second.area ? second : first
  // 以兩個裁切區估計每張的固定成本和像素成本。遇到第一次編譯的尖峰時限制斜率。
  const slope = Math.min(
    large.ms / large.area,
    Math.max((large.ms / large.area) * 0.19, (large.ms - small.ms) / Math.max(1, large.area - small.area)),
  )
  const duration = Math.max(0.01, ((large.ms + (area - large.area) * slope) * passes) / 1000)
  return {
    minimum: Math.max(1, Math.round(duration * 0.63)),
    maximum: Math.max(2, Math.ceil(duration * 1.65)),
  }
}
