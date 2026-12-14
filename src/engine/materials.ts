import * as T from 'three'
import { mat, paint, random } from './art'
import { noiseTexture, timber } from './surfaces'

function brush() {
  return paint(512, 512, (c, w, h) => {
    const rng = random(875)
    c.fillStyle = '#eee7d9'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 2300; i++) {
      c.fillStyle = rng() < 0.44 ? '#5e514628' : '#fffef88b'
      c.fillRect(rng() * w - w / 2, rng() * h, w * rng() + 80, 0.13 + rng() * 0.75)
    }
  })
}
function masonry() {
  return paint(512, 512, (c, w, h) => {
    const r = random(326)
    c.fillStyle = '#948781'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 4; i++) {
        const x = ((j % 2) * 0.5 + i) * 128,
          y = j * 64
        c.fillStyle = 'hsl(' + (8 + 21 * r()) + ' 36% ' + (29 + r() * 28) + '%)'
        c.fillRect(x + 2, y + 2, 124, 60)
        c.fillStyle = '#ffdda944'
        c.fillRect(x + 2, y + 2, 124, 3)
        c.fillStyle = '#230f1277'
        c.fillRect(x + 2, y + 59, 124, 3)
      }
    for (let i = 0; i < 43000; i++) {
      c.fillStyle = r() < 0.45 ? '#2b100c28' : '#fff4c826'
      c.fillRect(r() * w, r() * h, r() * 2, 1.6)
    }
  })
}
function patina() {
  return paint(512, 512, (c, w, h) => {
    const r = random(86)
    c.fillStyle = '#bb7938'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 148; i++) {
      const x = r() * w,
        y = r() * h
      for (let j = 0; j < 105; j++) {
        c.fillStyle = r() > 0.47 ? '#22564864' : '#529e8877'
        c.beginPath()
        c.arc(x + (r() + r() - 1) * 38, y + (r() + r() - 1) * 47, 0.55 + r() ** 3 * 7, 0, Math.PI * 2)
        c.fill()
      }
    }
  })
}
function relief(color: string, map: T.Texture, roughness: number, metal: number, scale: number) {
  // 先用相鄰高度產生切線空間法線。避開立方體探針在低解析度下
  // 對螢幕座標微分可能得到的零向量，否則無效像素會擴散到整張預濾反射。
  const canvas = map.image as HTMLCanvasElement
  const { width: w, height: h } = canvas
  const pixels = canvas.getContext('2d')!.getImageData(0, 0, w, h).data
  const normals = new Uint8Array(w * h * 4)
  const height = (x: number, y: number) => pixels[4 * (((y + h) % h) * w + ((x + w) % w))] / 255
  const v = new T.Vector3()
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      v.set(
        (height(x - 1, y) - height(x + 1, y)) * scale * 15,
        (height(x, y + 1) - height(x, y - 1)) * scale * 15,
        1,
      )
        .normalize()
        .addScalar(1)
        .multiplyScalar(127.5)
        .round()
      const j = 4 * (y * w + x)
      v.toArray(normals, j)
      normals[j + 3] = 255
    }
  const normalMap = new T.DataTexture(normals, w, h)
  normalMap.flipY = map.flipY
  normalMap.wrapS = map.wrapS
  normalMap.wrapT = map.wrapT
  normalMap.minFilter = T.LinearMipmapLinearFilter
  normalMap.magFilter = T.LinearFilter
  normalMap.generateMipmaps = true
  normalMap.needsUpdate = true
  return mat(color, roughness, metal, { map, normalMap })
}
/** 依需要建立材質，同一件作品可共用一組。已掛載的資源交由場景回收。 */
export const finishes = {
  brass: () => mat('#ebae5e', 0.265, 0.94),
  steel: () => relief('#bac8d5', brush(), 0.29, 0.87, 0.002),
  verdigris: () => relief('#e1ddd5', patina(), 0.63, 0.48, 0.015),
  glass: () =>
    new T.MeshPhysicalMaterial({
      color: '#addcdc',
      transparent: true,
      opacity: 0.31,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  crystal: () =>
    new T.MeshPhysicalMaterial({
      color: '#9ccffa',
      transparent: true,
      opacity: 0.65,
      roughness: 0.16,
      metalness: 0.34,
      clearcoat: 1,
      ior: 1.54,
      depthWrite: false,
    }),
  walnut: () => relief('#78472a', timber(), 0.39, 0.09, 0.009),
  rock: () => relief('#777675', noiseTexture(421, 256), 0.92, 0.025, 0.12),
  brick: () => relief('#fff4dd', masonry(), 0.86, 0, 0.047),
  concrete: () => relief('#b7afa2', noiseTexture(745, 256), 0.8, 0, 0.024),
  enamel: () =>
    new T.MeshPhysicalMaterial({
      color: '#103654',
      metalness: 0.41,
      roughness: 0.27,
      clearcoat: 1,
      clearcoatRoughness: 0.17,
    }),
  lamp: () => mat('#ffd687', 0.39, 0.02, { emissive: '#ff9f47', emissiveIntensity: 3.8 }),
  neon: () => mat('#94fff9', 0.17, 0.14, { emissive: '#20d7fe', emissiveIntensity: 3.2 }),
}
export const swatches: Record<keyof typeof finishes, string> = {
  brass: '黃銅',
  steel: '拉絲鋼',
  verdigris: '銅綠',
  glass: '玻璃',
  crystal: '水晶',
  walnut: '胡桃木',
  rock: '岩石',
  brick: '磚牆',
  concrete: '混凝土',
  enamel: '琺瑯',
  lamp: '暖燈',
  neon: '霓虹',
}
