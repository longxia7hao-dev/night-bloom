# 專案共享筆記（Claude Code × Codex）

## 專案是什麼

One Lamp：純靜態 HTML/CSS/JS（ES modules，無 build）的手機小遊戲。用一盞燈照亮植物、打蟲。

## 目前狀態

- 最後更新：2026-11-29（Claude）
- 進度：已上線 GitHub Pages 供睿哥手機測試。
  - repo：`longxia7hao-dev/one-lamp`（公開）
  - 網址：https://longxia7hao-dev.github.io/one-lamp/
  - push 到 `main` 約 1 分鐘自動更新；本機仍可雙擊 `開始玩.command` 在 127.0.0.1:4173 玩。
- v0.2（2026-11-29）：燈改成跟手（maxSpeed 725→6000）；盆栽 plant_0～3 修掉盆口那塊貼錯的棕色方塊；長大換階段時盆栽不再變半透明。
- 待辦：收睿哥 3～5 局的試玩回饋（看不看得懂、燈太快打不到蟲是否挫折、第幾局膩）。

## 睿哥的指示與決策

- 2026-11-29：要做成網路版在手機測；選擇 GitHub Pages 公開 repo（知道原始碼會公開）。

## 踩坑與注意事項

- 盆栽圖 plant_0～3 原本在盆口後方有一塊貼錯的棕色方塊（去背／合成殘留）。已用 `tools/fix_pot_rim.py` 以 plant_0 乾淨的盆緣沿橢圓補回；plant_4 被花葉擋住沒動。重新出圖時要檢查盆口。
- 燈速：`tuning.lamp.maxSpeed` 是燈追手指的上限，725 時手機上明顯拖慢、放手會停半路。打蟲要「燈夠穩」看的是另一個值 `swat.maxLampSpeed`（450），兩者別搞混。

- `assets/src/*.png` 是原圖，遊戲沒用到，`.gitignore` 排除，不上傳。
- 廣告目前是 `none`／`fake`（`?ads=fake`），沒有串任何真的廣告 SDK。
- 手機看到舊版時先強制重新整理；GitHub Pages 對檔案有約 10 分鐘快取。

## 變更日誌（新的在上）

- 2026-11-29｜Claude｜v0.2 依睿哥手機試玩回饋「燈很慢不跟手、盆栽破圖」：①燈速上限 725→6000，實測拖曳時燈每幀都貼在手指上；②修復 plant_0～3 盆口破圖（新增 tools/fix_pot_rim.py）；③換階段時舊圖保持不透明，只讓新圖淡入，避免盆栽閃半透明。

- 2026-11-29｜Claude｜建立 git repo 與 GitHub Pages 上線；新增 .gitignore、.nojekyll、本筆記。
