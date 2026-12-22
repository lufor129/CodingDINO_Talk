# Image as Executable Code · v6

CodingDINO 論文導讀的互動式簡報（21 頁，固定 16:9 畫布）。

故事主線：
- 從影像理解的四個痛點談起：驗不了、標不起、看不準、改不動。
- 示範「把影像寫成可執行程式」的四種能力。
- 介紹 CodingDINO 如何用 SFT 與 agentic RL（GRPO）訓練：reward 是凍結 DINO 算出的重建相似度。
- 最後用一張奈米片元件截面，談 reward 的侷限與 region mask／CD 驗收。

**線上觀看**：<https://lufor129.github.io/CodingDINO_Talk/>

## 操作

| 按鍵 | 功能 |
|---|---|
| ← / → | 翻頁，或在同一頁內走下一步 |
| O | 總覽 |
| N | 講稿 |
| P | 講者視窗 |
| F | 全螢幕 |

標 LIVE 的頁面可以直接操作，例如渲染比對、3D 標註導出、Process Lab 製程模擬、GRPO 排序長條與 region mask 重算。

## 檔案結構

```
site/              建好的簡報（index.html＋圖片、three.js），直接用瀏覽器開即可
v5_src/            簡報原始碼：各頁 HTML、互動腳本、樣式與 build 腳本
site_v4/index.html 前一版的樣式與翻頁引擎，build 時會沿用
TEM_Lab/           Process Lab（第 10 頁）的原始碼，打包後嵌入簡報
```

## 重建

```bash
python3 -I v5_src/build_v5.py      # 產生 site/index.html
```

修改 Process Lab 時，要先重新打包：

```bash
cd TEM_Lab && npm install && ./pack.sh   # 產生 TEM_Lab.html
```

## 出處與授權

- 論文：Yu et al., *Learning to Represent What We See as Code with Agentic Reinforcement Learning*（CodingDINO），[arXiv:2611.40817](https://arxiv.org/abs/2611.40817)。
- 論文圖片採 CC BY 4.0，每頁頁尾都標了出處；第 12 頁的生成對比圖是從附錄 Fig. 6–8 逐格裁切。
- benchmark 數字皆為原作者自報。
- 標「教學模擬」與 LIVE 的 demo 都是自製示意：截面影像、分數與訓練過程都是在瀏覽器裡即時算出的教具，不是論文的實驗，也不是任何真實樣品。
