# portfolio

張誠恩（Cheng-En Chang）的個人網站：純 HTML／CSS／JS，沒有建置步驟，部署在 Cloudflare Pages：https://makodo.ccwu.cc

## 本機預覽

```bash
python -m http.server 8080 --directory public
```

打開 http://localhost:8080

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
