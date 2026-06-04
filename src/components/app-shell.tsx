import Link from "next/link";
import { ReactNode } from "react";
import { redirect } from "next/navigation";

import { signOut } from "@/app/login/actions";
import { getCurrentSessionProfile } from "@/lib/auth";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getRoleLabel } from "@/lib/roles";

const navItems = [
  {
    href: "/",
    title: "總覽儀表板",
    copy: "看整體計畫、子計畫與執行率統計"
  },
  {
    href: "/projects",
    title: "計畫與權限",
    copy: "管理計畫、子計畫、角色與成員"
  },
  {
    href: "/budgets",
    title: "概算表管理",
    copy: "建立單筆科目、批次匯入與整理科目"
  },
  {
    href: "/expenses",
    title: "支出登錄",
    copy: "自然語句解析、重新解析與人工修訂"
  },
  {
    href: "/architecture",
    title: "正式規格",
    copy: "對照架構規格、角色權限與部署方向"
  }
];

export async function AppShell({
  title,
  description,
  activePath,
  children
}: {
  title: string;
  description: string;
  activePath: string;
  children: ReactNode;
}) {
  if (!hasSupabaseEnv()) {
    return (
      <div className="app-shell">
        <aside className="sidebar">
          <div className="brand-block">
            <p className="brand-overline">School Budget Platform</p>
            <h1 className="brand-title">計畫經費執行平台</h1>
            <p className="brand-copy">目前已接上 Supabase Auth 骨架，但還需要設定環境變數才能啟用登入。</p>
          </div>
        </aside>
        <main className="main-pane">
          <header className="topbar">
            <div>
              <h2 className="page-title">{title}</h2>
              <p className="page-copy">{description}</p>
            </div>
          </header>
          <section className="card span-12">
            <div className="section-head">
              <div>
                <h2>尚未設定 Supabase</h2>
                <p className="section-copy">請先參考 `.env.example` 建立 `.env.local`，填入專案 URL 與 Publishable Key。</p>
              </div>
            </div>
            <div className="empty-state">
              完成設定後，重新啟動開發伺服器，即可使用登入頁、受保護頁面與後續的權限控制流程。
            </div>
          </section>
        </main>
      </div>
    );
  }

  const { user, roles, primaryRole } = await getCurrentSessionProfile();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <p className="brand-overline">School Budget Platform</p>
          <h1 className="brand-title">計畫經費執行平台</h1>
          <p className="brand-copy">
            正式版施工骨架。先把多人協作、權限與子計畫架構搭穩，再接登入與雲端資料庫。
          </p>
        </div>

        <nav className="nav-group" aria-label="主選單">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link${activePath === item.href ? " active" : ""}`}
            >
              <span className="nav-title">{item.title}</span>
              <span className="nav-copy">{item.copy}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="badge-label">目前登入角色</span>
          <strong>{user.email}</strong>
          <div className="tag" style={{ marginTop: "10px" }}>
            {getRoleLabel(primaryRole)}
          </div>
          <p className="brand-copy" style={{ marginTop: "12px" }}>
            {roles.length
              ? `目前已偵測 ${roles.length} 個角色，接下來可依角色顯示管理功能。`
              : "目前尚未在 memberships 指派角色，請先確認管理者設定。"}
          </p>
          <form action={signOut} style={{ marginTop: "14px" }}>
            <button type="submit" className="ghost-button">
              登出
            </button>
          </form>
        </div>
      </aside>

      <main className="main-pane">
        <header className="topbar">
          <div>
            <h2 className="page-title">{title}</h2>
            <p className="page-copy">{description}</p>
          </div>
          <div className="user-badge">
            <span className="badge-label">雲端部署目標</span>
            <strong>Next.js + Supabase + Vercel</strong>
            <span className="muted">之後可再加 Cloud Run 處理匯入與報表工作</span>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
