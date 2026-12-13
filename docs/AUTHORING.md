# 為 3D Studio 新增作品

## 最短流程

在專案根目錄執行下列命令。ID 使用小寫英數字及連字號，建立後保留 ID，避免破壞分享連結與收藏紀錄。

```sh
npm run work:new -- paper-moon object 紙月
npm run dev
```

1. 選擇 object、scene 或 world 作為作品分類。編輯 `src/works/paper-moon/manifest.json` 的標題、說明、標籤、排序、日期和版本。
2. 在 `scene.ts` 建立場景。切到瀏覽器開啟 `#/work/paper-moon`，用 F3 複製喜歡的鏡位。將鏡位加入 views，寬幅與卡片構圖可另外指定 hero、cover。
3. 用下列命令產生預覽、封面和正式建置。瀏覽器需求見 [使用說明](../README.md)。草稿只輸出到 reports，正式封面會寫入指定作品目錄。

```sh
npm run covers -- paper-moon --draft
npm run covers -- paper-moon
npm run build
npm test
npm run test:e2e
```

省略作品 ID 會重建所有作品的封面。大廳透過 [catalog.ts](../src/catalog.ts) 自動發現 manifest 與場景，無須登記路由。預設以 order 遞增排列。新作品尚未出圖時會使用標誌代圖，正式建置會攔截缺少封面的作品。

## 場景介面

[型別定義](../src/engine/artwork.ts) 的 Build 收到空白 scene、renderer、取消訊號 signal、資源回收註冊函式 onDispose 及載入進度 report。回傳 Artwork 或 Promise。用公尺作世界單位，Y 軸朝上。物件展示可自訂比例與近裁切面。

- views 至少一個。eye 與 at 分別是相機座標與觀察中心，fov 是垂直視角的度數。
- tick 收到秒數 time、幀間隔 dt、相機 camera。靜止時 dt 可能為 0，避免自行啟動動畫迴圈。
- actions 可指定互動對象、標籤、切換狀態與專屬鏡位。將可動物件放在獨立群組，避免被靜態合批。
- state、restore 保存和還原作品狀態。一般操作用 state() 取得切換目標，攝影模式會呼叫 state(true) 另存物件當下角度，支援動畫過程中定格。請使用 boolean 或 number，還原時為舊版欄位提供預設值。
- detail 收到 low、standard 或 photo。可依裝置調整植被與倒影負擔。攝影時可提升細節，避免改變主體的位置或方向。相機會在單張照片中多次變更投影矩陣，特殊倒影請參考[溪谷水面](../src/works/creek/water.ts)的完整視錐處理。
- [art.ts](../src/engine/art.ts) 提供幾何、PBR、合批、實例、燈光及繪圖紋理工具。[surfaces.ts](../src/engine/surfaces.ts) 提供木紋、噪聲和光暈。
- 觀賞器會釋放場景內的幾何、材質、一般紋理和燈光陰影。自訂渲染目標、額外監聽器、未附掛的資源由作品透過 onDispose 回收。非同步工作需檢查 signal，避免切換作品後繼續載入。
- 照片和封面需要可讀取的畫布。將有授權的模型與紋理放在本機專案，避免跨來源資源污染畫布。使用固定亂數種子，方便重新取景。

## 匯入模型

建議匯出含網格與內嵌材質的標準 GLB。以下程式可在非同步 Build 中使用。相對路徑會交由 Vite 處理，適用於 Pages 子目錄。

```ts
import { loadModel } from '../../engine/model'

const model = await loadModel(ctx, new URL('./sculpture.glb', import.meta.url).href)
model.scene.position.set(0, 0, 0)
```

參考 [藝廊](../src/works/atrium/scene.ts)。已附上實際可用的 GLB，不需要安裝 Blender。要重新建模時可用 Blender 4.3 執行 `blender -b --factory-startup --python-exit-code 1 --python scripts/sculpture.py`。目前未附 Draco 或 KTX2 解碼器。

## 作品驗收

檢查寬窄螢幕、各鏡位、近距離裁切、操作、暫停、重新進入、瀏覽器 Console 及載入失敗。開啟開發工具比對繪製次數和資源數量，確認切換作品後沒有殘留。新作品若改變測試資料筆數，請一併維護對應斷言。
