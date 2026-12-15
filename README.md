# 3D Studio

[![《雲海天文台》實景，晚霞下的銅製圓頂和山谷](src/works/observatory/hero.webp)](https://reymnbvv-crypto.github.io/3DStudio/)

以繁體中文操作的個人 3D 創作收藏館。首頁只讀作品資料和封面，進入作品時才載入 Three.js、場景與模型。可直接分享個別作品的網址。

[作品大廳](https://reymnbvv-crypto.github.io/3DStudio/) · [整理與備份](docs/COLLECTION.md) · [步行探索](docs/EXPLORING.md) · [靜態攝影](docs/PHOTOGRAPHY.md) · [新增作品](docs/AUTHORING.md) · [技術展示場](docs/TECHNIQUES.md) · [進度與驗證](PROGRESS.md)

| 作品 | 特色 |
| --- | --- |
| [雲海天文台](https://reymnbvv-crypto.github.io/3DStudio/#/work/observatory) | [沿步道上山](https://reymnbvv-crypto.github.io/3DStudio/#/work/observatory/walk)，讀值夜手札、調整風雪和時間、開天窗尋月 |
| [海的另一盞燈](https://reymnbvv-crypto.github.io/3DStudio/#/work/lighthouse) | [擔任守塔人](https://reymnbvv-crypto.github.io/3DStudio/#/work/lighthouse/walk)，在碼頭拿起紅牌鑰匙，到前廊遇見虎斑貓。開窗煮咖啡、登塔點燈，夜裡回家等一班船，寫日記住到隔晨。詳見[灰岬生活指南](docs/LIGHTHOUSE.md) |
| [星軌儀](https://reymnbvv-crypto.github.io/3DStudio/#/work/orrery) | 改變星位與傳動速度，拆開機座，從八個鏡位近看行星與齒輪 |
| [靜謐之境](https://reymnbvv-crypto.github.io/3DStudio/#/work/creek) | [走過木橋](https://reymnbvv-crypto.github.io/3DStudio/#/work/creek/walk)，選晨霧、秋雨、初雪或星夜流螢，走進木屋尋找地圖與旅行懷錶 |
| [時光之心](https://reymnbvv-crypto.github.io/3DStudio/#/work/horology) | 慢放、逆轉或停在指定時間，更換面盤，從背面分解六輪機芯 |
| [光影藝廊](https://reymnbvv-crypto.github.io/3DStudio/#/work/atrium) | [走上二樓](https://reymnbvv-crypto.github.io/3DStudio/#/work/atrium/walk)，切換夜展看版畫，替 Blender 製作的《回聲》試換拉絲鋼與銅綠 |

## 使用

在啟用硬體加速、支援 WebGL 2 的瀏覽器中開啟。點愛心收藏、點封面進入作品、點資訊圖示查看內容。偏好設定、收藏與瀏覽紀錄存於這台裝置的瀏覽器，清除網站資料會清掉紀錄。公開網站只提供靜態資源。

| 操作 | 按鍵 |
| --- | --- |
| 環繞、縮放、平移 | 左鍵拖曳、滾輪、右鍵拖曳。觸控可單指旋轉、雙指平移及縮放 |
| 聚焦、互動 | 點兩下聚焦，使用「互動」面板操作物件 |
| 觀賞、飛行 | 1、2。飛行時拖曳轉向，WASD 移動、Q / E 升降、Shift 加速 |
| 預設鏡位、自動環繞 | 打開「鏡位」面板。R 回到初始鏡位 |
| 步行探索 | 3 進入，WASD 移動、Shift 跑步、空白鍵跳躍、C 蹲下、E 互動、J 手記、R 返回起點 |
| 暫停、隱藏介面、全螢幕 | 觀賞或飛行時按空白鍵、H、F |
| 攝影模式 | P 進入，點選對焦、比較 A/B、調整場景與三點打光、試算時間並選擇 1× 到 64× 超採樣，按 P 或 Esc 返回 |
| 開發工具 | F3 或偏好設定底部。可查看資源統計，編輯場景、光源與步行範圍，複製參數，切換線框和法線 |

點「作品資訊」可查看創作歷程與關聯作品、評分、寫筆記及加入清單。大廳支援多標籤和系列篩選。從「偏好設定」可[備份與還原](docs/COLLECTION.md)整份本機資料。

想比較同一個鏡位的不同風貌，可先在「互動」調整展品，再按 P 切到「場景」。攝影時的改動會和照片或書籤一起保存，退出攝影會回到原狀。以《時光之心》為例，先切到「機芯分解」鏡位，用「背面機芯分解」滑桿逐層觀察，再試試松綠銀鋼與琥珀側光。

[攝影相簿](https://reymnbvv-crypto.github.io/3DStudio/#/album)支援星號與分類、下載原圖、重返鏡位和設定個人作品封面。照片和鏡位只保存在這台裝置的瀏覽器。可用「我的鏡位」匯出與匯入 JSON，重現同一版本的作品。請下載想留下的原圖，詳見[攝影指南](docs/PHOTOGRAPHY.md)。

[步行探索](docs/EXPLORING.md)支援轉向、跑跳、近距離互動、空間音效和本機續走。點右上角喇叭可開啟音效，手機可同時用搖桿移動與另一指轉向。

從偏好設定或 F3 前往[技術展示場](https://reymnbvv-crypto.github.io/3DStudio/#/lab)，試用材質、日夜、雨雪、風與水面倒影。組裝方法見[共用素材指南](docs/TECHNIQUES.md)。

若畫面不順，請降低陰影解析度與渲染倍率上限。預設畫質會在每秒幀數太低時降低即時解析度與細節。選擇「自訂」可固定手動參數。低畫質會降低大型程序貼圖解析度，正式拍照恢復完整貼圖與地形細節。開發者可參考[觀賞效能與壓力測試](docs/PERFORMANCE.md)。

## 本機開發

建議 Node.js 24。從專案根目錄執行下列命令。

```sh
npm ci
npm run dev
```

## 用 Codex 加入作品

在專案內建立作品，支援以程式建模，或把現有的單檔 GLB 加入收藏館。以下兩個指令擇一執行。第二種做法需先把自己的模型放在 `incoming/paper-moon.glb`，會自動安排大小、燈光和四個鏡位。支援一般及 Meshopt 壓縮的 GLB，正式建置也會替適合的模型做無損壓縮，保留專案裡的原檔。

```sh
npm run work:new -- paper-moon object 紙月
npm run work:new -- paper-moon object 紙月 --glb incoming/paper-moon.glb
```

編輯 `src/works/paper-moon` 內的資料與場景，用 `npm run inspect -- paper-moon` 檢查多個鏡位及資源用量。執行 `npm run report -- paper-moon` 可把檢查結果整理成單一離線網頁，逐張檢視與複製鏡位。確認後用 `npm run covers -- paper-moon` 製作實景封面。大廳會自動載入作品。分類、動畫、步行動線和驗收流程見[新增作品指南](docs/AUTHORING.md)。部署時作品素材隨網站公開。

## 驗證與部署

```sh
npm test
npm run build
npm run test:e2e
```

建置時會檢查作品與 TypeScript。瀏覽器測試在本機 4173 埠啟動正式建置預覽，使用 Playwright 和 Chromium。沒有可用的瀏覽器時可用 `npx playwright install chromium` 安裝，或設定 `STUDIO_BROWSER` 指向 Chromium 執行檔。

GitHub Pages 使用 GitHub Actions 作為來源。推送至 main 後執行 [.github/workflows/pages.yml](.github/workflows/pages.yml)，只將建置好的 dist 發布至網站。部署後比對公開網址上每個檔案的 SHA-256，確認首頁、模型、封面及執行檔與本次建置一致。不需要後端或第三方金鑰。

## 資源

場景、封面、繪圖紋理及《回聲》皆由本專案程式產生。介面使用 [Manrope](https://github.com/sharanda/manrope)（OFL 1.1）、[Lucide](https://lucide.dev/license)（ISC / MIT），繁體中文使用系統字型。前端主要依賴 React、Three.js 與 Vite，確切版本見 [package-lock.json](package-lock.json)。
