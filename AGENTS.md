# block-zen（原木無重力方塊）專案規範

- 本專案為獨立 Git 儲存庫（`main` 分支），適用 `../webapp-kit` 共用規範與 `../webapp-kit/docs/TASTE.md`。
- 顯示名稱：繁中「原木無重力方塊」／英文「Block Zen」，版本標記為 `v001 · Beta`（`version.js` 內保持純 `v001`，頁首附加 `· Beta` 與純文字不可點署名 `by TaiOne`）。
- 零外部執行期 CDN；完整支援離線 PWA（`sw.js` 雙快取隔離）與單檔 `offline.html`。
- 儲存鍵限定 `block-zen.language` 與 `block-zen.state.v1`，僅使用直接 `localStorage.getItem/setItem/removeItem`（搭配 `try/catch`）以相容 `tools/history.mjs` 封存隔離。
- 分享鍵依 R053 置於主頁頁首與結算卡片（屬高分與每日種子互動遊戲）。
- 觸控拖曳維持 `40px` 上偏移防拇指遮擋，並保留點擊選放與鍵盤操作。
- 驗證指令：
  - `node tools/icons.mjs`
  - `node tools/offline.mjs`
  - `node --test tools/verify.mjs`
  - `node tools/smoke.mjs`
  - `node tools/preview.mjs`
