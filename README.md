# portfolio

張誠恩（Cheng-En Chang）的個人網站：純 HTML／CSS／JS，沒有建置步驟，部署在 Cloudflare Pages：https://makodo.ccwu.cc

## 本機預覽

```bash
python -m http.server 8080 --directory public
```

打開 http://localhost:8080

## 頁面

| 路徑 | 內容 |
|---|---|
| `public/index.html` | 首頁 |
| `public/work/*/` | 作品的設計過程 |
| `public/notes/*/` | 學習筆記，一篇一個資料夾；新增後要在首頁「學習筆記」加連結 |
| `public/demo/environment/` | 大學專題的互動展示（模擬資料，`demo.js`） |

- 每頁的頁首、頁尾是各自一份，改導覽列時每頁都要改。
- 新增頁面要一併加到 `public/sitemap.xml`。
- 改了 `style.css`、`main.js` 或 `demo.js`，要把所有頁面引用的 `?v=` 加一，訪客才會拿到新版。
- 安全標頭（`public/_headers`）不允許行內樣式，樣式一律寫在 `style.css`。

## 更新履歷 PDF

Chrome 產生的 PDF 要先修正文字層再放進 `public/`，不然搜尋不到「大學」「工具」這類字：

```bash
python tools/fix_pdf_text.py 履歷.pdf public/Cheng-En-Chang-resume.pdf
```

## 部署（Cloudflare Pages）

- Framework preset：None
- Build command：（留空）
- Build output directory：`public`（只發布這個資料夾，README 等 repo 檔案不會公開）

push 到 `main` 分支後，Cloudflare Pages 會自動部署。
