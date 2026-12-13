import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  optimizeDeps: {
    include: [
      'three',
      'three/addons/environments/RoomEnvironment.js',
      'three/addons/utils/BufferGeometryUtils.js',
      'three/addons/loaders/GLTFLoader.js',
      'three/addons/objects/Reflector.js',
    ],
  },
  build: {
    // Three.js 只在開啟作品後載入。
    chunkSizeWarningLimit: 850,
    assetsInlineLimit: 1024,
  },
})
