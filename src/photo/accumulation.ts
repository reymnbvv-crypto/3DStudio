const decode = Uint32Array.from({ length: 256 }, (_, i) => {
  const s = i / 255
  return Math.round((s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * 65535)
})
const encode = Uint8ClampedArray.from({ length: 65536 }, (_, i) => {
  const v = i / 65535
  return (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055) * 255
})

/** 以線性亮度混合每個子像素，並把 WebGL 的底端起始順序轉成 Canvas 的頂端起始順序。 */
export class Accumulator {
  readonly width: number
  readonly height: number
  readonly linear: Uint32Array
  count = 0
  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.linear = new Uint32Array(width * height * 3)
  }
  add(sample: Uint8Array) {
    if (sample.length !== this.width * this.height * 4) throw Error('採樣資料長度不符')
    const { linear } = this
    for (let i = 0, j = 0; i < sample.length; i += 4) {
      linear[j++] += decode[sample[i]]
      linear[j++] += decode[sample[i + 1]]
      linear[j++] += decode[sample[i + 2]]
    }
    this.count++
  }
  finish() {
    const { width, height, linear, count } = this
    if (!count) throw Error('沒有可合成的樣本')
    const rgba = new Uint8ClampedArray(width * height * 4)
    for (let y = 0; y < height; y++) {
      let dst = (height - 1 - y) * width * 4
      let src = y * width * 3
      for (let x = 0; x < width; x++) {
        rgba[dst++] = encode[Math.round(linear[src++] / count)]
        rgba[dst++] = encode[Math.round(linear[src++] / count)]
        rgba[dst++] = encode[Math.round(linear[src++] / count)]
        rgba[dst++] = 255
      }
    }
    return rgba
  }
}
