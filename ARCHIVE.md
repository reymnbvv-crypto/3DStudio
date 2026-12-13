# 3D Studio 開發紀錄

## 第一階段｜收藏館和觀賞器

[5ed258a](https://github.com/reymnbvv-crypto/3DStudio/commit/5ed258a) 已推送到 main。[首次 Pages 部署](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49130313309)成功。採相對資源路徑和雜湊路由，讓作品能直接在專案子路徑開啟。

- 大廳、分類與排序、搜尋、愛心、最近開啟、設定和直接網址。可進入靜謐之境、時光之心與光影藝廊。
- 環繞、飛行、鏡位、聚焦、互動、暫停、隱藏介面、全螢幕和 F3 統計。溪谷含即時倒影、光影、植被與木屋，懷錶包含可動機芯，藝廊實際匯入 Blender 生成的 GLB。
- Node 測試及正式建置通過。Chromium 軟體 WebGL 實際開啟三件作品，檢視鏡位和畫面，操作門、錶蓋及飛行。Playwright 檢查桌機與 320–1440 px 版面、Console、HTTP、手機觸控模擬。
- 在專案內的隔離副本建立第四件測試作品、產生封面、建置，並模擬 /3DStudio/ 子路徑在瀏覽器開啟。測試作品未納入正式目錄。
- 雲端對公開 github.io 的連線受環境網路限制，首次部署僅核對 Actions、部署狀態與本機子路徑。第二階段加入 GitHub 託管執行器對公開資源的檢查。

## 第二階段｜超採樣靜態攝影與本機相簿

[77d3a15](https://github.com/reymnbvv-crypto/3DStudio/commit/77d3a15) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49133070584)建置、部署與公開驗證皆成功，GitHub 託管執行器逐一比對 26 個檔案的 SHA-256。

- 沿用 Three.js 相機與作品狀態，加入可還原的凍結鏡頭、焦距、點選對焦、景深、調色、構圖、書籤、PNG / JPEG 以及分塊超採樣。照片、縮圖和自訂封面分開存入 IndexedDB，可下載原圖。
- 6 項單元與 7 項 Chromium 操作測試及正式建置通過。涵蓋重返構圖比對、取消後重拍、IndexedDB 停用和手機橫直切換。重現雙指手勢會影響後續按鈕的問題後，讓畫布接管手勢，重測通過。
- 實測 3840 × 2160 的 4× 懷錶與溪谷、7680 × 4320 的 1× 懷錶和 640 × 360 的六種採樣。小圖 1×、4×、16× 對 64× 的平均色差約為 2.08、0.82、0.33（0 至 255）。相同構圖有無分塊也進行了比對。沒有執行高成本的 8K 64×。
- 詳見[攝影指南](docs/PHOTOGRAPHY.md)。
