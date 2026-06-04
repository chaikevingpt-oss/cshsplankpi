# 計畫經費執行平台

目前工作區同時保留兩種成果：

- `index.html` / `app.js` / `styles.css`
  原始前端原型，適合快速驗證操作流程
- `src/` + `package.json`
  正式網站施工骨架，採 `Next.js + TypeScript`

## 正式版骨架

已完成：

- 正式網站基礎結構
- 左側主選單與多頁面資訊架構
- 儀表板、計畫權限、概算表管理、支出登錄、規格對照頁
- 假資料模型，對應計畫、子計畫、科目、支出與操作紀錄

## 啟動方式

```bash
npm install
npm run dev
```

預設可在本機 `http://localhost:3000` 查看。

## Netlify 部署

這個專案已補上 [netlify.toml](C:\Users\user\Documents\1150604001\netlify.toml:1)，可直接部署到 Netlify。

部署前請先在 Netlify 專案的 `Site configuration` → `Environment variables` 設定：

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL`

`NEXT_PUBLIC_SITE_URL` 請填你的正式網站網址，例如：

```text
https://your-site.netlify.app
```

Supabase 也要同步加入允許的網址：

- `Authentication` → `URL Configuration`
- `Site URL`：填正式 Netlify 網址
- `Redirect URLs`：至少加入
  - `https://your-site.netlify.app/auth/callback`
  - 如果要支援預覽站，也可再加入 `https://deploy-preview-*.--your-site.netlify.app/auth/callback`

基本部署流程：

```bash
npm install
npm run build
```

然後把這個專案推到 GitHub，再到 Netlify 匯入該 repository 即可。Netlify 官方目前對 Next.js App Router 提供完整支援，部署時會自動用 OpenNext adapter 處理 SSR、Middleware 與 Server Actions。

## 相關文件

- `Formal_Website_Architecture_Spec.md`
  正式網站架構規格書

## 建議下一步

- 在 `.env.local` 設定 Supabase 環境變數
- 接上 `Supabase Auth` 與登入頁
- 建立正式資料庫 schema
- 導入角色權限與 Row Level Security
- 把目前假資料頁面改成真正資料讀寫流程
