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

## 系列、技術與作品關係

作品資料可選填下列欄位。作品資訊會顯示「創作歷程」和關聯連結，搜尋可比對製作技術。「我的紀錄」中的個人評分、筆記、清單和個人標籤只存於瀏覽器，不應放進公開資料。

```json
{
  "series": "山巔觀測計畫",
  "techniques": ["程序雲海", "實例化林木"],
  "related": ["orrery"],
  "history": [
    { "date": "2026-12-14", "version": "1.0.0", "summary": "加入觀測室與目鏡。" }
  ]
}
```

`related` 使用已存在的作品 ID，不得指向自己。每筆歷程的日期不得早於創作日。大廳按歷程日期由新到舊排列，歷程文字只描述變動，沒有保存舊場景副本。更新作品時應考量鏡位、收藏和步行存檔的相容性。更動識別碼會切斷舊資料的對應，變更版本會影響續走和匯入鏡位。完整範例見[天文台資料](../src/works/observatory/manifest.json)。

## 場景介面

[型別定義](../src/engine/artwork.ts) 的 Build 收到空白 scene、renderer、取消訊號 signal、資源回收註冊函式 onDispose 及載入進度 report。回傳 Artwork 或 Promise。用公尺作世界單位，Y 軸朝上。物件展示可自訂比例與近裁切面。

- views 至少一個。eye 與 at 分別是相機座標與觀察中心，fov 是垂直視角的度數。
- tick 收到秒數 time、幀間隔 dt、相機 camera。靜止時 dt 可能為 0，避免自行啟動動畫迴圈。
- actions 可指定互動對象、標籤、切換狀態與專屬鏡位。填入 object 就能直接點選模型，省略時由面板或步行目標觸發。將可動物件放在獨立群組，避免被靜態合批。
- state、restore 保存和還原作品狀態。一般操作用 state() 取得切換目標，攝影模式會呼叫 state(true) 另存物件當下角度，支援動畫過程中定格。請使用 boolean 或 number，還原時為舊版欄位提供預設值。
- detail 收到 low、standard 或 photo。可依裝置調整植被與倒影負擔。攝影時可提升細節，避免改變主體的位置或方向。相機會在單張照片中多次變更投影矩陣，特殊倒影請參考[溪谷水面](../src/works/creek/water.ts)的完整視錐處理。
- [art.ts](../src/engine/art.ts) 提供幾何、PBR、合批、實例、燈光及繪圖紋理工具。[surfaces.ts](../src/engine/surfaces.ts) 提供木紋、噪聲和光暈。
- 觀賞器會釋放場景內的幾何、材質、一般紋理和燈光陰影。自訂渲染目標、額外監聽器、未附掛的資源由作品透過 onDispose 回收。非同步工作需檢查 signal，避免切換作品後繼續載入。
- 照片和封面需要可讀取的畫布。將有授權的模型與紋理放在本機專案，避免跨來源資源污染畫布。使用固定亂數種子，方便重新取景。

## 直接加入 GLB

已有單一模型時，可在建立作品時加上 `--glb`。把有權公開的檔案放進專案，例如 `incoming/fold.glb`，再執行下列命令。來源有空白時請加引號。

```sh
npm run work:new -- fold object 摺光 --glb incoming/fold.glb
npm run dev
```

指令會檢查模型，將原檔複製成 `src/works/fold/model.glb`，同時產生作品資料和 `scene.ts`。原檔不變，同名作品會被攔下。之後要更新時，可直接替換作品內的模型，更新 manifest 版本並重新出圖。提交時只需加入作品目錄，避免重複保存來源檔。

| 分類 | 自動安排的展示方式 |
| --- | --- |
| object | 有底座的物件。可切換展示旋轉與模型自帶的動畫。 |
| scene | 不加底座的場景。可環繞、飛行和攝影。 |
| world | 可繞行的展台和石地。按 3 進入步行，靠近作品按 E 停轉或重新旋轉，有一則手記。 |

[模型展示範本](../src/engine/modelExhibit.ts)會在來源節點外加一層群組，依載入時的外框置中、縮放，設定正面、斜側、背面、俯瞰及兩種封面構圖。用「互動」選擇動畫，再按同一項可暫停。攝影與書籤可重現當時的動作。若模型具有大幅位移的動畫，請檢查播放全程的構圖，必要時自訂鏡位。

編輯自動產生的 `scene.ts` 可調整下列選項。front 是繞 Y 軸旋轉的弧度，clip 從 0 起算，background 是背景顏色。

```ts
import { modelExhibit } from '../../engine/modelExhibit'
import model from './model.glb?studio'

export default modelExhibit(model, {
  kind: 'object',
  front: Math.PI / 2,
  clip: 0,
  background: '#12202b',
})
```

- 採用 glTF 2.0 的 GLB，內嵌網格、材質和貼圖。匯入時先檢查標頭、頂點、相依檔案與常見壓縮格式。建置時再檢查作品內用 `?studio` 或 `new URL` 靜態引用的 GLB。支援一般模型與使用 EXT 或 KHR Meshopt 的模型。請避免需要 Draco 或 KTX2 解碼器的檔案，在瀏覽器檢查材質和動畫是否完整。
- 新作品範本以 `?studio` 匯入。開發伺服器讀入原檔，正式建置會嘗試[無損壓縮網格與貼圖](PERFORMANCE.md)，不需要額外上傳。原本的 `new URL` 寫法可繼續使用原檔。既有作品要採用自動壓縮，在模組頂層匯入 GLB 並把網址交給 `loadModel` 或 `modelExhibit`。
- 如果要走進匯入的建築，請保留真實尺度，在自訂場景中載入模型，再依下方的步行規格建立動線。一般展示範本只建立展台周圍的地面和碰撞區。

## 把模型放入自訂場景

以下程式可在非同步 Build 中使用。相對路徑會交由 Vite 處理，適用於 Pages 子目錄。

```ts
import { loadModel } from '../../engine/model'

const model = await loadModel(ctx, new URL('./sculpture.glb', import.meta.url).href)
model.scene.position.set(0, 0, 0)
```

參考 [藝廊](../src/works/atrium/scene.ts)。已附上實際可用的 GLB，不需要安裝 Blender。要重新建模時可用 Blender 4.3 執行 `blender -b --factory-startup --python-exit-code 1 --python scripts/sculpture.py`。

## 讓作品可以步行

```sh
npm run work:new -- dusk-path world 暮色步道
```

world 範本提供能立刻測試的地板、展台、步行地點、雕塑互動、聲音、手記和狀態還原。執行 `npm run dev` 後開啟 `#/work/dusk-path/walk`。分類和功能分開，scene 類別也能啟用步行。請在 manifest 的 modes 放入 `walk` 並從 Build 回傳 [world](../src/explore/world.ts)。

| 欄位 | 做法 |
| --- | --- |
| start、places | 填入腳底的 x、y、z 和面向。yaw、pitch 用弧度，預設看向 -Z。步行時按 F3 可複製位置。 |
| limits、floor | 指定活動邊界和地面取樣函式。用目前腳底高度區分樓層，設定材質、區域和天花板。短階梯指定 stepped，無法通行的地面用 blocked。 |
| colliders | wall 建立牆、欄杆和家具，circle 建立柱體。上下界為絕對高度。旋轉門需同步更新碰撞中心和 Y 軸角度。 |
| encounters | 定義準心目標 at、作用距離 reach、容許偏差 width，皆以公尺計。id 對應 actions，也可提供 item 指向一個能拿起的群組。zones 限制活動區，guard 可回傳無法執行的原因。 |
| discoveries | id 應保持唯一，使用 zone 或 action 指定手記的觸發條件。 |
| sounds | 設定音源位置 at、參考距離 range 和相對音量 volume。可依聽者所在區域調整 gain 和 cutoff。音源種類見 [Sound](../src/explore/world.ts)。 |
| game | 選用的 [WalkGame](../src/explore/world.ts) 可在進出步行時讀寫獨立狀態。參考[守塔人生活](../src/works/lighthouse/session.ts)。 |

角色半徑 0.235 m，站立高度 1.78 m，蹲下 1.12 m，最大台階高差 0.275 m。地形網格和行走高度應共用同一個函式。可參考[溪谷地形](../src/works/creek/land.ts)、[開門與階梯](../src/works/creek/world.ts)和[上下層動線](../src/works/atrium/world.ts)。

- 展品以正面朝向局部 +Z 製作，將擺放的旋轉和縮放放在根群組。拿起時會複製節點、共用幾何與材質，將根群組轉正後依包圍盒取景。適用於靜態網格和階層組裝件。參考[木屋物件](../src/works/creek/props.ts)如何重用[懷錶](../src/models/watch/watch.ts)。
- 在 F3 勾選「顯示碰撞範圍」。綠框是牆與柱，橙圈是互動目標。這些線不會進入攝影成品。碰撞採簡化幾何，匯入 GLB 後仍需為步行建立可通行區和障礙。
- 製作封面和開啟作品時都會檢查步行地點、碰撞體、互動和手記。修改場地或存檔結構時更新 version，避免採用過期位置。角色落地和薄牆遮擋的測試見 [walk.test.mjs](../tests/walk.test.mjs)。
- 驗收時依[步行操作指南](EXPLORING.md)實走，每條動線來回一次，確認跳躍、重訪、拿起放回、手記、觸控和進出攝影都正常。

需要讓遊戲在攝影時暫停並於返回時還原，可以在 `world.game` 提供 `enter`、`leave`、`save` 和 `accepts`。遊戲狀態另有格式版號。用 `values` 存數值和開關，文字及操作另存於 `notes` 和 `events`，避免寫入鏡位。以 `Action.walkOnly` 排除觀賞時無法使用的操作，用 `Encounter.available` 決定準心當下是否顯示。可在 manifest 設定 `walkLink.start` 和 `walkLink.resume` 更換進入與續玩的文字。

## 作品驗收

[逐件測試](../tests/works.spec.mjs)會讀取每件作品的 manifest，在正式建置中開啟作品、檢查模式、操作鏡位、進入可步行的起點。支援攝影的作品會輸出 384 × 216 的 1× 圖片、下載並檢查畫面，結果在 `test-results` 下。只測剛加入的作品時，可將下面的 fold 換成實際 ID。

```sh
npm run covers -- fold
npm run build
npm run test:e2e -- works.spec.mjs --grep "作品 / fold /"
```

發布前執行完整測試。另檢查寬窄螢幕、各鏡位、近距離裁切、操作、暫停、重新進入、瀏覽器 Console 及載入失敗。開啟開發工具比對繪製次數和資源數量，確認切換作品後沒有殘留。

## F3 編輯與實景檢查

進入作品後按 F3。統計區有實際每幀的三角形、繪製次數及紋理數，並估算幾何緩衝與貼圖大小。相同緩衝只計一次，實例依啟用數量計面數。貼圖估算依像素格式和 mipmap 計算，不含顯示驅動、臨時畫面、壓縮差異及瀏覽器快取。計算結果不等同整體 GPU 用量。

1. 按「編輯場景」，點選畫面中的網格或搜尋節點。可以展開子節點或移到上一層。靜態合批的部分會一起移動，使用相同材質的零件會一起變色。
2. 輸入相對父節點的位置、角度或縮放，調整金屬度、粗糙度和發光。切到「燈光」可改光源強度與顏色，點光源及聚光燈還能調整範圍。會動的物件可先暫停再改。
3. 有步行功能時，切到「步行」調整起點、地點、碰撞體或互動範圍。開啟「顯示碰撞範圍」檢查動線。會使用世界驗證器檢查起點、尺寸與地點。動態互動中心在編輯時以固定座標預覽。
4. 按「複製參數」取得作品 ID、版本、目前節點和修改清單。位置沿用場景單位，欄位顯示角度，複製時使用弧度。交給 Codex 時請參照名稱、原始建模函式與路徑，不要把執行期的物件編號當作永久 ID。
5. 可按「還原」重設全部暫時修改，離開編輯也會還原。預覽不會寫入專案。正式修改後重新製作封面並驗證互動與碰撞。

在專案根目錄執行 `npm run inspect -- atrium`，可一次指定多件作品，不填 ID 會檢查全部。產出位置在 `reports/`，不更新正式封面。

- `atrium-profile.json` 包含節點、實例、幾何、材質、紋理、面數較高的網格，各鏡位的構圖、繪製次數、三角形和耗時。實景繪製包含陰影、反射等額外通道，也包含首次編譯和讀回成本。共用幾何的面數和單幀的繪製面數應分開解讀。
- `atrium-views.webp` 依序排列橫幅、封面、各預設鏡位，最多列出前 80 張。每個視角另有獨立的 WebP。

若要鎖定時間、天候和燈火，將環境變數 `STUDIO_SHOTS` 指向[自訂鏡位 JSON](../scripts/lighthouse-views.json)。每張可填 `state`，套用在作品的初始狀態上。設 `runtime: true` 會保留作品本身的分區策略，額外記錄暖機後單幀的 `frameMs`。離線比較只會配對場景狀態與分區方式都相同的鏡位，有計時資料時會在「場景統計」列出該幀的毫秒數。

若需比較低畫質、一般和拍照細節，或確認連續換館時資源釋放，請見[觀賞效能與壓力測試](PERFORMANCE.md)。

## 離線比較畫面與複製鏡位

已有檢查圖時執行 `npm run report -- atrium` 即可產生 `reports/3DStudio-Inspection-default.html`。這份 HTML 內嵌檢查圖和統計，無須連線或再次渲染。用瀏覽器開啟後，點縮圖或按方向鍵切換鏡位。按「複製鏡位」取得完整精度的 `View` 物件，可直接貼入 `scene.ts` 的 `views`。瀏覽器無法自動複製時，會顯示可自行複製的文字。想連同時刻和調色重新拍攝，請使用[攝影模式的鏡位檔](PHOTOGRAPHY.md)。

檢查遠景精度和貼圖節省了多少資源時，可用下列三行指令。各行的作品 ID 可一次指定多件，省略會檢查全部。

```sh
npm run inspect -- creek horology --detail=low
npm run inspect -- creek horology --detail=photo
npm run report -- creek horology --detail=photo --compare=low
```

第三行會寫入 `reports/3DStudio-Inspection-photo-vs-low.html`。左側為 `--compare`，右側為 `--detail`。拖動中央滑桿比較細節，或點下方的畫質名稱單獨檢視。兩個選項可用 `default`、`low`、`standard` 和 `photo`。資料中相機位置、視角、時間或尺寸不同的畫面只會顯示主圖。版本不符時請重新執行檢查。舊報告未記錄時間時，沿用檢查工具預設的 2.4 秒。

請從同一版場景產出兩組畫面。同版本號下的程式變動和自訂動畫仍可能影響比較。重新製作同一組畫質報告會覆寫對應的 HTML。作品很多時建議分批並另存檔名，因為圖片會直接嵌在檔案內。檢查頁留在本機，不會加入 GitHub Pages 的部署內容。

## 可共用的星軌儀

從 `src/models/orrery/orrery.ts` 匯入 `orrery`。呼叫 `const model = orrery(parent, true)` 加入三角形較少、無點光源的桌上版。以 `model.root` 調整擺設位置和大小，底面在局部 y = 0。大型獨立作品用 `orrery(parent)`。兩者共用機座、黃道盤、擺輪、行星紋理和傳動週期。

每幀傳入 `model.tick(dt)`，用 `model.state` 控制動力、反向、速度、太陽燈、子午圈、玻璃和機座拆解。公轉週期按地球一圈 96 秒換算，星位、尺寸和距離為示意。手動調整後可呼叫 `model.tick(0)` 刷新。攝影時使用 `model.save(true)` 一併記下機座升起的進度，再以 `model.restore(state)` 復原。
