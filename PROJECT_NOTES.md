# 專案共享筆記（Claude Code × Codex）

## 專案是什麼

One Lamp：純靜態 HTML/CSS/JS（ES modules，無 build）的手機小遊戲。用一盞燈照亮植物、打蟲。

## 目前狀態

- 最後更新：2026-11-29（Claude）
- 進度：已上線 GitHub Pages 供睿哥手機測試。
  - repo：`longxia7hao-dev/one-lamp`（公開）
  - 網址：https://longxia7hao-dev.github.io/one-lamp/
  - push 到 `main` 約 1 分鐘自動更新；本機仍可雙擊 `開始玩.command` 在 127.0.0.1:4173 玩。
- 待辦：收睿哥 3～5 局的試玩回饋（看不看得懂、燈太快打不到蟲是否挫折、第幾局膩）。

## 睿哥的指示與決策

- 2026-11-29：要做成網路版在手機測；選擇 GitHub Pages 公開 repo（知道原始碼會公開）。

## 踩坑與注意事項

- `assets/src/*.png` 是原圖，遊戲沒用到，`.gitignore` 排除，不上傳。
- 廣告目前是 `none`／`fake`（`?ads=fake`），沒有串任何真的廣告 SDK。
- 手機看到舊版時先強制重新整理；GitHub Pages 對檔案有約 10 分鐘快取。

## 變更日誌（新的在上）

- 2026-11-29｜Claude｜建立 git repo 與 GitHub Pages 上線；新增 .gitignore、.nojekyll、本筆記。
