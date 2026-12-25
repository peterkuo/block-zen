# block-zen 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `block-zen` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 提供一款安靜、無印木質／紙感、無倒數壓力的 9×9 方塊消除遊戲，隨時拿起玩幾步、隨時鎖屏自動存檔。

### 🏛️ 不可動憲法原則
- 無印低彩度靜物質感、零廉價 emoji 圖示（統一線條 SVG）、等寬數字不抖動、零外部執行期 CDN。
- 觸控拖曳自動上偏 `40px` 防拇指遮擋；零倒數計時、隨時鎖屏自動存檔。
- 保留 18 語系、純文字不可點 `v001 · Beta by TaiOne` 署名、R053 主頁分享鍵、離線單檔 `offline.html`。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-25`：「9×9 極簡木質／紙感棋盤（含 3×3 宮格淡線），單指拖曳下方 3 枚幾何積木進盤（拖曳時自動加 40px 上偏移防拇指遮擋），湊滿整行、整列或 3×3 宮格即整排壓縮消除並計 Combo。零倒數計時、隨時鎖屏自動存檔、無盡高分 PB 與每日開局種子挑戰。」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-25`｜`offline.html` 與 R042 清單連結衝突｜`tools/history.mjs` 的 `fixedHTML()` 禁止任何 `href=` 或 `src=`；因此 `index.html` 保留原生 `<a href="https://peterkuo.github.io/webApps/">`，而 `tools/offline.mjs` 在打包單檔時將其轉為純文字網址（可選取複製、零外連風險），兼顧線上體驗與未來歷史封存相容性。
- `2026-12-25`｜`localStorage` 封存隔離限制｜`tools/history.mjs` 只對直接呼叫 `localStorage.getItem/setItem/removeItem(` 做前綴隔離，若把 `localStorage` 賦值給變數或呼叫 `.clear()` 會拒絕封存；本專案統一以直接呼叫的 `safeGet/safeSet/safeRemove` 包裝 `try/catch`。
- `2026-12-25`｜無盡與每日雙進度獨立保存｜在 `block-zen.state.v1` 內分開存放 `runs.endless` 與 `runs.daily`（附日期戳記），讓玩家可暫停無盡局去挑戰當日種子後無痛切回。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-25`｜雙模式操作｜除了主要觸控／滑鼠拖曳外，同時支援「點選方塊 → 點棋盤或方向鍵 + Enter」作為無障礙與鍵盤操作備援。
- `2026-12-25`｜橫向手機 844×390 版面｜在 `@media (orientation: landscape) and (max-height: 540px)` 切換為左棋盤＋右狀態/托盤雙欄布局，確保矮螢幕不裁切托盤。
- `2026-12-25`｜單步復原（Undo）｜保留一步完整快照（含分數、連擊、PRNG 狀態與結算前盤面），符合低壓力禪意與誤放容錯需求。

### 踩坑與解法（防重踩）
- `2026-12-25`｜窄手機 `#language` 寬度下限｜`design.md` 規定 `#language` 寬度 ≥ `7.4rem` 且 `white-space: nowrap`，已確認在 `390px` 寬度下保留 `min-width: max(7.4rem, 112px)` 仍不擠爆標題。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-25`｜不做倒數計時與連擊壓力音效｜與「無壓力原木方塊」核心定位相悖。
- `2026-12-25`｜不做無聲音訊防休眠｜嚴守 `design.md` R020，音效僅在使用者放置／消除瞬間短暫觸發。

## 📥 第四層：近期討論收件區（待壓縮）

- `2026-12-25`｜首版 `v001 · Beta` 已推送 `peterkuo/block-zen`（`ab8fe55`），GitHub Pages API 回報 `built`，已入 `directory_queue` `id: 14`；`.github/workflows/verify.yml` 因目前 OAuth token 缺 `workflow` scope 先移除，日後視需要補回。
- `2026-12-25`｜`prefers-reduced-motion: reduce` 踩坑｜無頭 Edge 預設觸發 `prefers-reduced-motion: reduce`，使 `* { transition-duration: 0.01ms !important }` 導致 `.drag-ghost` 在同步量測 `getBoundingClientRect()` 時還停在舊矩陣；於 `.drag-ghost` 明確宣告 `transition: none !important` 後跟手零延遲。`[promote:family]`
