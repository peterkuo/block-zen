# block-zen 專案交接

## 目標與使用情境
- 顯示名稱：原木無重力方塊 / Block Zen（`v001 · Beta`）。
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
- 狀態：待 GitHub Pages 部署完成後執行 `node tools/publish-app.mjs block-zen --publish --queue` 入佇列同步。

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
- 正式站建置完成後將比對 `git rev-parse HEAD`、`git ls-remote origin refs/heads/main` 與 `version.js` / `offline.html` HTTP 200。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count?p=/block-zen/&t=block-zen`，僅限正式站線上瀏覽觸發一次，排除本機、離線單檔與參數。
- Search Console：尚未設定（待另行確認）。

## 已測項目與結果、實機待測項目
- `node tools/icons.mjs` & `node tools/offline.mjs`：PASS（產出 180/192/512 原木 3×3 PNG 圖示與零外連 `offline.html`）。
- `node --test tools/verify.mjs`：PASS（18/18，涵蓋 18 語系、雙快取隔離、GoatCounter 隱私隔離、歷史封存相容性、離線單檔一致性、R042 署名與 40px 偏移）。
- `node tools/stability-lint.mjs block-zen`：PASS（0 error, 1 warn：`app.js:913` `clipboard.writeText()` 實已包在 `try/catch` 內並有 textarea 降級）。
- `node tools/stability-smoke.mjs block-zen`：PASS（5/5 gates）。
- `node tools/smoke.mjs`：PASS（9×9 棋盤、放置計分、Undo、localStorage 重整還原、每日種子決定性、觸控拖曳 `40px` 上偏移實測、桌面 `1280×800` 與手機直橫向 `390×844` / `844×390` 無溢位、`de`／`ar` RTL、`file:// offline.html` 載入，0 console/page errors）。
- 實機待測：iOS Safari 加入主畫面後頂端安全區清晰度、單手拇指 40px 偏移手感與靜音鍵行為；Android Chrome 安裝模式。

## 已知限制與下一步
- 已知限制：本機開發、驗收與 Git 首次提交已完成；`gh-throttle` 顯示 `createRepository` 處於 GitHub secondary rate limit 冷卻至 `2026-12-25T07:52:24.046Z`。
- 下一步：等待計時器喚醒後執行 `gh-throttle.mjs acquire` → 建立 GitHub 公開倉 `peterkuo/block-zen` → 推送 `main` → 啟用 Pages → 驗證線上 `version.js`／`offline.html` → 執行 `publish-app.mjs block-zen --publish --queue` 入目錄佇列 → 收尾釋放鎖並自動 archive 本對話。
