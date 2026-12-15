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

## 第三階段｜第一人稱探索與共用世界工具

[33aa875](https://github.com/reymnbvv-crypto/3DStudio/commit/33aa875) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49138216918)建置、部署與驗證皆成功，在 GitHub 託管執行器確認公開的 26 個檔案符合本次建置。

- 溪谷與藝廊可用獨立網址進入步行，也能由大廳與資訊頁續走。地形共用高度函式，移動採分步碰撞。支援踏階、欄杆、旋轉門、蹲下、跑跳、視線遮擋、手持觀察、位置與發現紀錄。Web Audio 空間音效由訪客開啟。
- 溪谷木屋加入可取下的手繪圖及共用懷錶，藝廊有二樓步道和十件可拿起翻面的版畫。重製封面。關門時略過被擋住的室內物件或屋外倒影，木屋正面鏡位的 WebP 輸出相同，繪製次數從 277 降至 153，三角形從 440,778 降至 340,914。
- F3 可顯示碰撞與互動目標、複製鏡位或步行位置。新增 world 範本，開啟作品與製作封面時都會檢查起點、碰撞與手記。另在隔離副本建立第四件 world 並在 /3DStudio/ 子路徑實際操作。
- 14 項 Node 與 11 項 Playwright 測試、正式建置通過。Chromium 軟體 WebGL 驗證雙指觸控模擬、空間音效輸出與回收、鎖定滑鼠、位置還原及樓梯動線。修正視線漏判極薄牆壁以及減少動畫時直式取景框延後一幀的問題。
- [步行指南](docs/EXPLORING.md)記錄操作與導覽，[新增作品指南](docs/AUTHORING.md)說明場景與行走規格。

## 第三階段擴充｜GLB 匯入與擴充收藏館

[793d574](https://github.com/reymnbvv-crypto/3DStudio/commit/793d574) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49140902407)確認部署後公開的 26 個檔案符合建置結果。

- 在專案執行 `npm run work:new -- <id> object 作品名 --glb <檔案.glb>`。也可選 scene 或 world。匯入前檢查格式、頂點、外部資源與解碼器。建置時重新檢查靜態引用的 GLB。失敗範例包含來源越界、缺少貼圖、檔案損壞及重名。
- `src/engine/modelExhibit.ts` 與 `modelFit.ts` 依來源外框設定比例、構圖、燈光與展示台，可切換動畫與還原定格。支援打包為 data URL 的小型模型及共用骨架釋放。互動面板的動作可省略點選物件，避免對相同網格重複做射線測試。
- 修正長名稱撐寬手機版、手記被提示遮住、作品 ID 為 all 時的相簿篩選，以及同一分頁切換步行網址後畫面與網址不同步。分享步行入口不會帶出個人存檔。
- 19 項 Node 測試、正式建置、15 項 Playwright 測試通過。新增[逐件測試](tests/works.spec.mjs)自動讀取作品清單，檢查各個模式和網址，對開放攝影的作品下載並解碼 384 × 216 試拍。另驗證本機 26 個部署檔案。
- 在隔離副本建立三類 GLB 作品、產生封面，於 /3DStudio/ 子路徑操作。包含 592 位元組的小模型及遠離原點、有兩段動畫的模型。選第二段動畫、暫停、拍攝 512 × 288 的 4× 照片，重返鏡位後再拍，兩張 RGB 資料完全一致。
- 六件作品的測試館變更首頁排序並使用長標題，實測輪播、收藏、手記、觸控和瀏覽器上一頁與下一頁。另加入 ID 為 all 的作品驗證相簿篩選。在正式作品中以鍵盤從林地走過橋、開門進屋、翻看地圖與懷錶，取得全部四項發現。測試品未加入正式作品庫。

## 第四階段 A｜獨立技術展示場與自然環境

[50c24bb](https://github.com/reymnbvv-crypto/3DStudio/commit/50c24bb) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49205148652)部署後逐一核對 30 個公開檔案。

- 從偏好設定與 F3 進入展示場，試用 12 種材質、日夜、風霧、雨雪、飄散物及溪流、湖泊、海面。程序素材與自然環境可跨作品組裝。展示場不列入作品庫與個人紀錄。
- 21 項 Node、16 項 Playwright 測試和正式建置通過。將溪谷和懷錶的水面、植被及 HDR 燈箱移入共用模組時，兩件作品的 12 張鏡位及封面草稿與改前逐位元組相同。

## 第四階段 B｜光影與攝影整合

[fc325fa](https://github.com/reymnbvv-crypto/3DStudio/commit/fc325fa) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49206431187)部署後逐一核對 31 個公開檔案。

- 環境光遮蔽、暈染、空氣光束、柔化陰影和環境照明可獨立設定。整合即時和分塊攝影，效果隨鏡位保存。展示場支援局部反射，天窗與林間加入散射光束。詳見[技術展示場](docs/TECHNIQUES.md)。
- 23 項單元、17 項瀏覽器測試與正式建置通過。使用 6 塊與單張比對四個場景，在 480 × 270 與景深 32% 的分界線平均色差皆小於 0.4 / 255。

## 第四階段 C｜場景編輯與實景檢查

[fc39e2f](https://github.com/reymnbvv-crypto/3DStudio/commit/fc39e2f) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49207189989)部署後逐一核對 33 個公開檔案。

- F3 可選取模型、編輯物件、燈光、材質與碰撞，暫時預覽並複製參數。`npm run inspect` 產生多鏡位實景圖、拼圖與資源報告。
- 25 項 Node、18 項 Playwright 測試和正式建置通過。實測涵蓋 GLB、步行起點驗證、複製參數和離開時復原。

## 第四階段 D｜星軌儀

[93dfd18](https://github.com/reymnbvv-crypto/3DStudio/commit/93dfd18) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49208764133)部署後逐一核對 37 個公開檔案。

- 八顆行星與地月系統、黃道刻度、擺輪和齒輪，可分層升起、逆轉與調速。提供八個預設鏡位和共用桌上版。
- 27 項單元、20 項瀏覽器測試和正式建置通過。實測機座半開時還原影像相同。

## 第五階段 A、B｜雲海天文台

[849da31](https://github.com/reymnbvv-crypto/3DStudio/commit/849da31) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49212589703)部署後逐一核對 43 個公開檔案。

- 完成可探索的山巔場館與目鏡、手札、連到獨立作品的桌上星軌儀。月面與星空為程序生成的美術設計。
- 驗證 9 個可達地點、11 個互動點、上樓下樓與存檔還原，對照同一鏡位確認合批與細節分級降低繪製成本。操作見[步行指南](docs/EXPLORING.md)。

## 第五階段 C｜進階攝影

[df4505a](https://github.com/reymnbvv-crypto/3DStudio/commit/df4505a) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49214310220)部署後逐一核對 43 個公開檔案。

- 支援望遠鏡觀測轉攝影，A/B 比較和位置輸入、臨時攝影燈、調色、焦面光圈取樣、分塊試算與鏡位 JSON。
- 34 項單元與 25 項瀏覽器測試通過。以目鏡照片和星軌儀特寫驗證，保留原有相簿。採用即時材質與光圈取樣來控制計算成本。見[靜態攝影](docs/PHOTOGRAPHY.md)。

## 第五階段 C｜個人館藏與備份

[cff78d7](https://github.com/reymnbvv-crypto/3DStudio/commit/cff78d7) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49215976836)部署後逐一核對 46 個公開檔案。

- 清單、評分、個人標籤、私人筆記、進階搜尋與相簿分類。備份保留原圖，逐塊檢查後合併，設定可另選套用。
- 41 項單元及 13 項相關瀏覽器測試通過。新環境還原後下載原圖逐位元組比對，另測試損壞檔、重複匯入與儲存失敗。

## 第五階段 D｜分區、釋放資源與大量館藏

[4512bec](https://github.com/reymnbvv-crypto/3DStudio/commit/4512bec) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49218719262)部署後逐一核對 47 個公開檔案。

- 靜態合批保留索引，溪谷與高山草甸按區剔除，遠景降低面數，攝影恢復完整幾何。室內機械展件可按需載入，換館主動釋放 WebGL 環境。大廳與相簿每頁 24 件。
- 45 項單元、30 項整合測試與 4 輪共 20 次換館檢查通過。詳見[效能測試](docs/PERFORMANCE.md)。

## 第五階段 D｜模型與封面傳輸

[8f0f993](https://github.com/reymnbvv-crypto/3DStudio/commit/8f0f993) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49219586963)部署後逐一核對 68 個公開檔案。

- 建置時產生響應式封面與橫幅，按需無損壓縮內嵌 GLB。保留建模原檔與本機攝影封面。48 項單元和 12 項相關瀏覽器測試通過，詳見[效能測試](docs/PERFORMANCE.md)。

## 第五階段 D｜初見之境三件舊作

[299fd64](https://github.com/reymnbvv-crypto/3DStudio/commit/299fd64) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49223370855)部署後逐一核對 70 個公開檔案。

- 《靜謐之境》加入四種天候預設和旅行懷錶入口，《光影藝廊》提供夜展和三軸投射材質，《時光之心》支援六輪機芯分解、走時與面盤調整。保留舊的鏡位索引與存檔版本。
- 50 項單元、34 項瀏覽器測試與兩輪換館檢查通過。三件作品分別定格還原後逐像素相同。另驗證九張 4× 試拍與相簿重複合併。

## 第五階段｜攝影輸出與舊書籤相容性

[680a063](https://github.com/reymnbvv-crypto/3DStudio/commit/680a063) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49225457284)部署後逐一核對 70 個公開檔案。

- 修正選回預設尺寸後，自訂像素舊值讓整份相簿備份失敗。已存照片保留原始寬高和位元組，舊書籤保留構圖，重拍時採用有效的長邊。
- 正式建置、52 項單元與 35 項瀏覽器測試通過。以 9 張舊格式相片和 9 個尺寸異常的鏡位測試備份。

## 第四、五階段｜離線檢查頁

[569c9e9](https://github.com/reymnbvv-crypto/3DStudio/commit/569c9e9) 已推送到 main。[Pages 工作流程](https://github.com/reymnbvv-crypto/3DStudio/actions/runs/49226095977)建置、部署與公開驗證均通過。

- [鏡位報告](scripts/report.mjs)與 [HTML 範本](scripts/templates/report.html)將 inspect 的實景圖、相機參數和統計整合為單一 HTML。重新產生報告不需要啟動渲染器。可用方向鍵、觸控或拖動分隔線，複製 View 給 Codex 使用。詳見[使用方式](docs/AUTHORING.md#離線比較畫面與複製鏡位)。
- 五件作品的 40 個預設鏡位、5 張橫幅與 5 張封面分別使用 low 和 photo 細節輸出。逐一驗證 50 組畫面、100 張圖片的解碼與尺寸、相機與繪製次數。另試單一細節、相機或時間不符、剪貼簿備援、320 到 1920 像素寬、360 × 740 及 740 × 360 觸控模擬。
- 正式建置、54 項 Node 與 2 項新增的 Playwright 測試通過。這一步只改作者工具、文件和測試，與已通過 35 項瀏覽器測試的 680a063 各自建置，70 個網站檔案的路徑和 SHA-256 完全相同。
- 此環境的 Chromium 禁止導覽至 file://。改用斷網瀏覽器載入完整的 HTML 原文，並以測試分頁提供同一個檔案，確認沒有其他網路請求。未在實機檔案管理員驗證。

## 海島燈塔｜雙向掃光與主燈拉桿

[光束 7cd4bea](https://github.com/reymnbvv-crypto/3DStudio/commit/7cd4bea) · [拉桿 2e3ab0d](https://github.com/reymnbvv-crypto/3DStudio/commit/2e3ab0d)

- 重現雨霧俯視時一束光脫離燈室、反向轉動。負 Z 方向的光束經 `lookAt` 後仍帶有 X、Z 軸旋轉，單獨覆寫 Y 軸會讓朝向與中心位置不一致。改由同一轉盤帶動透鏡、兩束光和反光，遠景只替換透鏡模型。觀賞模式依畫面時間重啟，守塔人沿用生活時間。
- [光束回歸測試](scripts/lighthouse-beacon.mjs)隨 `node scripts/lighthouse.mjs --logic` 執行。由後製矩陣還原兩端，檢查繞行一圈時的起點、方位、長度與關燈三秒後續轉。修正前在 22.5° 重現，修正後通過。另用 Chromium 軟體 WebGL 每 5° 檢查一次，並開啟空氣光束比對雨霧、俯視和夜間側景。
- 正式建置、75 項 Node 測試及 3 項海島相關 Playwright 測試通過。另走過守塔人登塔、開燈、拍照、隔夜讀檔和觸控模擬還原備份的流程。
- 主燈拉桿改為沿面板兩側軸座共用的銅軸開合。修正前關燈時握把兩端相差 11.7 公分，開燈後反向傾斜。修正後兩端等高，手部與互動點跟隨握把，縮小瞄準範圍以免指向旁邊的機座也能觸發。
- 加入開關兩態的轉軸、握把和互動點回歸檢查。正式建置、87 項 Node 測試、Chromium 登塔路線（邏輯、鍵鼠、模擬觸控）通過。以正面、側面、低角度靜幀核對，並在正式建置版從正面與側面按 E 連續開關。

## 海島燈塔｜工具間備用窗框

[室內玻璃 800d789](https://github.com/reymnbvv-crypto/3DStudio/commit/800d789)

- 靠牆待修的三片玻璃改用室內材質，保留原有透明度與反光。工具間外窗沿用雨滴效果。[海島測試](scripts/lighthouse.mjs)會檢查兩處玻璃的材質。
- Chromium 軟體 WebGL 重現並複驗雨天的備用窗框，另檢查低畫質夜景。標準畫質 560 × 536 同鏡位比對，修正前後的晴天備用窗框與雨天外窗各自逐像素一致。正式建置、75 項 Node 測試、2 項相關 Playwright 測試和海島步行測試通過。
