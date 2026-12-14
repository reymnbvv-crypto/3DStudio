# 技術展示場與共用素材

從大廳的「偏好設定」或作品內的 F3 進入[技術展示場](https://reymnbvv-crypto.github.io/3DStudio/#/lab)。使用一般觀賞、飛行、鏡位和暫停操作。這個場地獨立載入，沒有作品卡片、收藏、瀏覽紀錄和相簿項目。離開即重設實驗參數。

## 看出差別

- 開「實驗設定」選中央試樣。試試拉絲鋼、銅綠和琺瑯，換到「中央試樣」觀察燈箱形狀和高光。也可點小球後按畫面中的採用按鈕。
- 切到「湖上日落」選黃昏，改變風力、湖泊或海面，開關平面倒影。再下場雨，水面會產生雨圈。
- 用「星空」選晴朗、星夜，開日夜循環看月亮、雲與星群移動。選定時刻會停止循環。暫停動畫可固定波紋及飄散物進行比較。
- 用「水面與樹影」比較霧氣、雪花和樹影。日夜與氣候是美術設計的模擬，沒有地理定位與氣象資料。

## 在作品內組裝環境

在[作品建置函式](AUTHORING.md)呼叫下列模組。完整例子見[展示場](../src/lab/scene.ts)。單位為公尺，Y 軸朝上。

```ts
import { outdoors } from '../../nature/outdoors'
import { water } from '../../nature/water'
import type { Build } from '../../engine/artwork'

const build: Build = (ctx) => {
  const sky = outdoors(ctx, {
    defaults: { hour: 17.5, wind: 25, sky: 0 },
    span: 18,
    shelters: [{ min: [-3, -1, -4], max: [3, 5, 4] }],
  })
  const lake = water(ctx, { kind: 1, width: 200, length: 200, y: -0.1 })
  return {
    views: [{ name: '暮光', eye: [3, 1.6, 4], at: [0, 1.9, -2] }],
    parameters: sky.parameters,
    state: () => ({ ...sky.state }),
    restore: (s) => { sky.restore(s); lake.invalidate() },
    detail: (level) => {
      sky.detail(level)
      lake.resize(level === 'low' ? 384 : 1024)
    },
    tick(frame) {
      sky.update(frame)
      lake.wind.value = sky.wind.value
      lake.drizzle.value = sky.state.sky === 3 ? 1 : 0
      lake.sunPower.value = sky.day
      lake.direction.value.copy(sky.sun.position)
      lake.tint.value.copy(sky.horizon)
      lake.animate(frame.time)
      // 相機靜止時會重用上一次倒影。環境改變時，可主動標記更新。
      if (sky.state.cycle) lake.invalidate()
    },
  }
}
export default build
```

- [天候](../src/nature/weather.ts)的時刻以小時表示。風力、霧氣使用 0 至 100。天氣、飄散物的索引依序對應 `skies` 和 `particles`。`readWeather` 可整理缺值和範圍。時間循環每 4 分鐘走完一天。
- [戶外光](../src/nature/outdoors.ts)整合[天穹](../src/nature/sky.ts)、日月主光、半球光、指數霧和[粒子](../src/nature/particles.ts)。用 `span` 控制陰影半寬，`target` 移動中心，`azimuth` 以弧度改變日照方向。`shelters` 的世界座標包圍盒可排除室內雨雪或飄散物。
- 需要兩組天空時，傳入 `parent` 群組並自行切換 `scene.fog`。見[溪谷的舊作與新天空](../src/works/creek/seasons.ts)。[雨雪表面](../src/nature/coating.ts)的 `surface` 用世界位置、法線與避雨區決定濕潤或覆雪程度，`foliage` 讓實例化林木和陰影用同一組風場。雪在切換天候時即時顯示，沒有累積厚度。
- [山巒](../src/nature/ridges.ts)以三層封閉山帶包圍場地。[植被](../src/nature/garden.ts)用 `conifers` 和 `meadow` 批次建立樹木、野花和草。草地回傳的函式接受 0 至 1 的顯示比例。使用固定種子讓重拍的位置一致。
- [水面](../src/nature/water.ts)的 `kind` 依序為溪流、湖泊及海面。平面反射會多繪製一次場景，靜止時可共用結果。若場景不需要反射，將 `reflected.value` 設為 false。拍攝分塊時以整張的視錐決定反射。
- [程序材質](../src/engine/materials.ts)的 `finishes` 按需產生 12 種表面。相同零件可共用材質，紋理在裝置上生成。玻璃和水晶採半透明加高光，沒有逐像素折射。可搭配[程序 HDR 燈箱](../src/engine/softbox.ts)。已掛載的網格與材質交由場景回收，額外的渲染目標或未掛載的備用材質需用 `ctx.onDispose` 回收。
- [三軸投射](../src/engine/projection.ts)可直接用於沒有 UV 的靜態網格，例如 `triplanar(finishes.steel(), 1.4)`。三個方向依模型法線混合紋理，沿模型局部座標取樣。詳見[替換雕塑表面](../src/works/atrium/echo.ts)。[展場燈光](../src/works/atrium/exhibition.ts)將版畫壁燈投影在牆面和畫布上，集中照明另用聚光燈。
- [共用齒相](../src/models/gearing.ts)與[懷錶軸位](../src/models/watch/train.ts)用齒數推算六輪的節圓、速比與相位。分解時輪組沿原軸分層展開，開啟後蓋並暫時隱藏錶鏈。可調整分解比例、轉速與方向。這些是幾何演示，未模擬摩擦與發條動力。
- [作品介面](../src/engine/artwork.ts)的 `parameters` 支援範圍、選項與開關。保持標籤唯一。畫面使用時呼叫 `get` 及 `set`，作品自行定義資料的保存與還原。步行時可從手記的「調整場景」操作。

## 光影與效能

從「偏好設定」的光影效果比較開關。手動調整會進入自訂，保留畫質數值。攝影時在「調色」調整，效果隨相簿和鏡位保存，離開攝影後回復觀賞設定。

| 畫質 | 陰影邊長 | 特效預設 |
| --- | --- | --- |
| 低 | 關閉 | 保留環境照明 |
| 中 | 1024 | 加上柔化陰影 |
| 高 | 2048 | 加上高光暈染與空氣光束 |
| 極致 | 4096 | 加上環境光遮蔽 |

- 環境照明使用作品的 HDR 燈箱或預濾環境貼圖。選「中央試樣」，把粗糙度調到 10% 再開「中央局部反射」可看見周圍的山、湖與展台。這是由 [CubeCamera](../src/engine/probe.ts) 取樣現場六個方向，成本約是再畫六次縮圖。只在開啟與環境變更時重拍，循環時每半個場景小時重拍一次。平面水面反射另有獨立開關。
- 環境光遮蔽在畫面空間使用成對的深度斜率估算接觸陰影，對遠景逐步減弱。高光暈染取樣線性色彩的亮部。兩者共用[攝影後製](../src/photo/darkroom.ts)及分塊邊界。透明物不寫入深度，畫面外的遮蔽物也不會參與。
- [空氣光束](../src/engine/beams.ts)的 `beam(scene, start, end, radius, color, intensity)` 會建立局部橢球形散射區，依視線與場景深度積分，最多同時取前四個啟用的光束。可調整回傳物件的 `intensity`，也可改變 `node` 的位置與方向。需由作者指定光路，沒有模擬多次散射。展示場的星夜和藝廊的天窗可觀察效果。
- 柔化陰影調整主光的 PCF 採樣範圍，需要啟用陰影。一般畫質的效能保護會在持續低幀率下降低即時解析度，必要時暫停畫面後製並簡化細節，F3 會顯示狀態。靜態輸出使用拍攝時的效果與偏好的陰影解析度。

## 建築與觀測

- 共用的[建築元件](../src/models/architecture.ts)包括 `workshop` 材質組、窗扇、滑門、護欄、長椅、桌子、階梯和提燈。[家具](../src/models/furniture.ts)有沙發、書櫃、桌燈與吊燈。`joinParts` 用於固定組件，壓平子群組並合併同材質零件。把可開合、拿起、獨立編輯或帶燈光的物件留在群組外。
- [天文台場地](../src/works/observatory/site.ts)讓建模與步行共用階梯尺寸、門窗位置和圓頂開口。多層空間依腳底高度決定樓層，門板碰撞跟隨滑動量。另見[動線測試](../tests/observatory.test.mjs)。
- [雲海](../src/nature/cloudSea.ts)沿著山腰展開，以風場驅動高度變化。一般、低畫質與拍攝會切換網格細度並回收前一份幾何。月面選用[程序貼圖](../src/nature/lunar.ts)，由天空著色器決定朝向和表面明暗。
- [互動物件](../src/explore/world.ts)可選填 `tilt` 設定初始檢視傾角、`transcript` 顯示可讀文字、`workId` 連到獨立作品。光學觀察用 `optics` 指定轉軸、方向和目標，詳見[天窗與望遠鏡](../src/works/observatory/instruments.ts)。
- 聲源可填入 `gain(listener)`，按聆聽位置、場景狀態和天候改變相對音量。內建音場以 Web Audio 平滑過渡，預設關閉。風、雨、爐火、流水、葉聲、鳥鳴、室內和鐘擺皆可與腳步和按鍵搭配使用。
