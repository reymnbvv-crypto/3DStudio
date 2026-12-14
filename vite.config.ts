import { defineConfig } from 'vite'
import { studioAssets } from './scripts/assets.mjs'
export default defineConfig({
  base: './',
  plugins: [studioAssets()],
  optimizeDeps: {
    include: [
      'three',
      'three/addons/environments/RoomEnvironment.js',
      'three/addons/utils/BufferGeometryUtils.js',
      'three/addons/loaders/GLTFLoader.js',
      'three/addons/libs/meshopt_decoder.module.js',
      'three/addons/objects/Reflector.js',
    ],
  },
  build: {
    // Three.js 只在開啟作品後載入。
    chunkSizeWarningLimit: 850,
    assetsInlineLimit: 1024,
  },
})
