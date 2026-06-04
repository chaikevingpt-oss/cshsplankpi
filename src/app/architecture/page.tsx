import fs from "node:fs";
import path from "node:path";

import { AppShell } from "@/components/app-shell";

export default function ArchitecturePage() {
  const specPath = path.join(process.cwd(), "Formal_Website_Architecture_Spec.md");
  const spec = fs.readFileSync(specPath, "utf8");
  const preview = spec.split("\n").slice(0, 40).join("\n");

  return (
    <AppShell
      title="正式規格對照"
      description="這一頁把目前施工中的網站骨架，直接對照正式規格書，方便後續逐步落地。"
      activePath="/architecture"
    >
      <section className="dashboard-grid">
        <article className="card span-5">
          <div className="section-head">
            <div>
              <h2>目前已落地</h2>
              <p className="section-copy">先把網站骨架、導航結構與關鍵頁面固定下來。</p>
            </div>
          </div>
          <div className="activity-list">
            <div className="activity-item">
              <strong>頁面骨架</strong>
              <div className="muted">儀表板、計畫權限、概算表管理、支出登錄、規格對照</div>
            </div>
            <div className="activity-item">
              <strong>資料層級</strong>
              <div className="muted">計畫、子計畫、科目、支出、角色與操作紀錄</div>
            </div>
            <div className="activity-item">
              <strong>下一個施工點</strong>
              <div className="muted">Supabase Auth、資料表 schema、RLS 權限規則</div>
            </div>
          </div>
        </article>

        <article className="card span-7">
          <div className="section-head">
            <div>
              <h2>規格書節錄</h2>
              <p className="section-copy">正式開發時可一邊對照這份文件，一邊補實際功能。</p>
            </div>
          </div>
          <pre
            style={{
              margin: 0,
              whiteSpace: "pre-wrap",
              lineHeight: 1.7,
              color: "var(--muted)",
              fontFamily: "Consolas, monospace"
            }}
          >
            {preview}
          </pre>
        </article>
      </section>
    </AppShell>
  );
}
