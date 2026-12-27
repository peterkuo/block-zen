# block-zen 專案交接

## 目標與使用情境
- 顯示名稱：原木無重力方塊 / Block Zen（`v002 · Beta`）。
- 核心定位：9×9 極簡木質／紙感棋盤（含 3×3 宮格淡線與交錯底色），單指拖曳下方 3 枚幾何積木進盤（觸控拖曳自動上偏 `40px` 防拇指遮擋），湊滿整行、整列或 3×3 宮格即無重力消除並累計連擊 Combo。零倒數計時、鎖屏自動存檔、無盡高分 PB 與每日開局種子挑戰。
- 裝置優先順序：一般全裝置（行動裝置單手直握優先，橫向自動切換左右並排；桌面滑鼠拖曳／點擊與鍵盤方向鍵皆可用）。

## 使用者已確認的偏好、專案例外及原因
- 本版採 `v001 · Beta` 發表（依 `publishing.md` 沿用 `v001` 編號，頁首顯示 `v001 · Beta by TaiOne`）。
- R053 分享鍵歸類：屬分數／每日種子挑戰遊戲，分享按鈕放在**主頁頁首**與結算卡片。
- 選字保護：僅 `#board`、`#tray` 互動拖曳區啟用 `user-select: none` 與 `touch-action: none`；標題、版號、`by TaiOne`、分數、說明文字皆維持自由選取與複製。
- 音效：無靜音／無聲防休眠音訊；僅於使用者操作當下以 Web Audio 產生短促木質輕響（可在「？」設定關閉）。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js`：主介面、無印木質/和紙 Design Tokens、9×9 規則與拖曳引擎。
- `locales.js`：18 語系完整翻譯（含 `de` 長字與 `ar` RTL）。
- `site.js` / `download.js` / `versions.js` / `sw.js`：PWA 雙快取隔離（`manual` / `browser`）、GoatCounter 線上瀏覽統計、離線單檔下載、按需載入歷史版本。
- `localStorage` 鍵：`block-zen.language`、`block-zen.state.v1`（帶 `schemaVersion: 1`，損毀 JSON 自動降級重建不白屏；僅用直接 `getItem/setItem/removeItem` 相容歷史封存隔離）。
- 獨立保留 `endless` 與 `daily` 兩組進行中盤面，切換模式不覆寫另一邊進度。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/offline.mjs` 產生零外鏈 `offline.html`（內嵌 `style.css`、`version.js`、`locales.js`、`app.js`、`LICENSE`，並將外部公開目錄連結轉為純文字網址以符合零 `href`/`src` 封存規範）。
- `node tools/icons.mjs` 程式繪製原木 3×3 圖示（180/192/512 PNG），零外部素材。
- 授權與署名：MIT License（TaiOne）。

## 本次更新的通用偏好與範本同步狀態
- 已依 `webapp-kit` 最新 `AGENTS.md`、`docs/TASTE.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md` 建立（2026-12-25）。
- 18 語系 `tools/directory-names.json` 已填齊並通過 `validateDirectoryNames`。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- 本機 `catalog.local`：已執行 `node tools/catalog.mjs --add block-zen "原木無重力方塊"`（`--refresh` 因本機 4417 清單服務未啟動回傳 `fetch failed`，待啟動服務後自動刷新）。
- GitHub 公開目錄投遞箱：已入 `directory_queue`（`id: 14`，`status: pending`，`version: v001`，`url: https://peterkuo.github.io/block-zen/`，`sha: ab8fe55603771abe15a64ccab8fbc3f6e7e19a68`），待 `webApps` 專屬窗口 `flush`。

## 本機預覽、測試、建置及發布指令
- 圖示：`node tools/icons.mjs`
- 離線單檔：`node tools/offline.mjs`
- 單元驗收：`node --test tools/verify.mjs`
- 瀏覽器煙霧測試：`node tools/smoke.mjs`
- 本機預覽：`node tools/preview.mjs`
- 發布：`node tools/publish.mjs`（或自 `webapp-kit` 呼叫 `publish-app.mjs`）

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/block-zen`（已建立）
- 分支：`main` 根目錄部署 Pages
- 正式網址：`https://peterkuo.github.io/block-zen/`
- 備註：目前 GitHub CLI OAuth token 未含 `workflow` scope，已自首推移除 `.github/workflows/verify.yml`（本地 `tools/verify.mjs` 與 `tools/smoke.mjs` 均已全過）；日後授權 `workflow` scope 後可再自 `webapp-kit/template` 補回。

## 如何查核線上版本與本機待發布內容
- 遠端推送：`origin/main` 與本機 `HEAD` 一致（初始部署 `ab8fe55603771abe15a64ccab8fbc3f6e7e19a68`）。
- Pages 部署查證：GitHub Pages API `repos/peterkuo/block-zen/pages/builds/latest` 回報 `status: built`、`commit: ab8fe55603771abe15a64ccab8fbc3f6e7e19a68`、`https_enforced: true`；本機網路暫時連線 `peterkuo.github.io:443` 逾時（連同 `webApps` 亦逾時），尚未完成本機直接 HTTP 200 抽驗，待網路恢復後補跑 `node tools/smoke.mjs --url https://peterkuo.github.io/block-zen/`。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count?p=/block-zen/&t=block-zen`，僅限正式站線上瀏覽觸發一次，排除本機、離線單檔與參數。
- Search Console：尚未設定（待另行確認）。

## 已測項目與結果、實機待測項目
- **2026-12-26 `v002 · Beta`（依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕）**：
  - 瘦身 `.status-panel`（移除常駐 `.seed-row`，Daily 僅於模式列旁顯示日期徽章與歷史日期「回今日」按鈕，`#hintLine` 改為棋盤頂緣浮動輕提示），`#undo` 移入 `#tray` 左側拇指熱區（`≥ 44px`），`#newGame` 移入「？」設定區徹底遠離 `#undo`（落實 R099）；手機 `.board-frame` 高度扣除額由 `396px` 降至 `306px` 搶回棋盤面積，並於 `min-width: 780px` 開放桌機／平板橫向雙欄。
  - 修復舊日分享連結 `#mode=daily&day=YYYY-MM-DD` 覆寫本地今日 Daily 進度的問題：新增 `runs.dailyArchive` 隔離保存歷史日期挑戰與 `hashchange` 即時切換，搭配 `#returnToday` 一鍵回今日；升級 `#share` 輸出戰績（消除區數、最高連擊）與 9×9 純文字等寬棋盤縮圖（`■`/`□`，落實 R102）。
  - 修復點選／觸控誤亮 `(4,4)` `.kb-focus` 框（改為僅鍵盤導覽時顯示）；補齊鍵盤選取立即預覽（`e.stopPropagation()` 防冒泡誤放）與桌機滑鼠 Hover 棋盤中心對齊預覽；`#gameover` 新增 `#retryUndo` 最後一步救援按鈕；Combo 改為連續 3 步無消除才歸零並修復快手連消 `clearTimer` 互踩與溫潤微光動畫；升級 `#toast` 為 `popover="manual"` Top Layer（R098）；18 語系補齊 `returnToday`、`undoLast`、`shareStats`。
- `node tools/offline.mjs`：PASS（重建 `v002` 零外鏈 `offline.html`）。
- `node --test tools/verify.mjs`：PASS（18/18）。
- `node tools/smoke.mjs`：PASS（含歷史日期存檔隔離、短點不誤亮 `kb-focus`、鍵盤立即預覽、R098 Toast Popover、40px 觸控偏移、桌機／手機直橫向、`de`/`ar` RTL、`file:// offline.html`，0 errors）。
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs block-zen`：PASS（0 error, 0 warn）。
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs block-zen`：PASS（5/5 gates）。
- 實機待測：iOS Safari 加入主畫面後頂端安全區清晰度、單手拇指 40px 偏移手感與靜音鍵行為；Android Chrome 安裝模式。

## 已知限制與下一步
- 已知限制：
  - 目前 GitHub CLI OAuth token 未含 `workflow` scope，已移除 `.github/workflows/verify.yml`（不影響 Pages 部署，本地驗收全過）。
  - 本機網路連線 `peterkuo.github.io:443` 暫時逾時（已透過 Pages API 確認 `ab8fe55` 為 `built`），待網路恢復後補測線上 `smoke.mjs --url` 與 4417 `--refresh`。
  - 公開目錄已入投遞佇列 `id: 14`，待 `webApps` 專屬窗口執行 `flush` 合併上線。
- 下一步：待使用者實機體驗 iOS/Android 手感與 40px 偏移回饋；日後若移除 `Beta` 轉正，再依流程編 `v002` 並自動封存 `v001`。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
