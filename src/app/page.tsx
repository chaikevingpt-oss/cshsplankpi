import { AppShell } from "@/components/app-shell";
import { getDashboardData } from "@/lib/dashboard-data";

export default async function DashboardPage() {
  const dashboard = await getDashboardData();
  const rankedSubprojects = [...dashboard.subprojectSummaries]
    .sort((a, b) => b.utilization - a.utilization)
    .slice(0, 8);

  return (
    <AppShell
      title="總覽儀表板"
      description="首頁現在已從 Supabase 真資料彙整計畫、子計畫、概算表與支出，讓平台開始具備正式總覽能力。"
      activePath="/"
    >
      <section className="dashboard-grid">
        <article className="card span-12">
          <div className="section-head">
            <div>
              <h2>正式版總覽</h2>
              <p className="section-copy">這裡已經不是假資料，而是直接根據目前資料庫內容聚合出來的執行概況。</p>
            </div>
            <div className="tag">Supabase 真資料</div>
          </div>
          <div className="hero-stat-grid">
            <div className="hero-stat">
              <span>計畫數</span>
              <strong>{dashboard.projectCount} 個</strong>
            </div>
            <div className="hero-stat">
              <span>子計畫數</span>
              <strong>{dashboard.subprojectCount} 個</strong>
            </div>
            <div className="hero-stat">
              <span>整體執行率</span>
              <strong>{dashboard.utilization.toFixed(1)}%</strong>
            </div>
          </div>
        </article>

        <article className="card span-7">
          <div className="section-head">
            <div>
              <h3>核心指標</h3>
              <p className="section-copy">主管最常看的數字先集中在這裡。</p>
            </div>
          </div>
          <div className="metric-grid">
            <div className="metric-card">
              <span>總預算</span>
              <strong>{dashboard.totalBudget.toLocaleString("zh-TW")} 元</strong>
            </div>
            <div className="metric-card">
              <span>已執行</span>
              <strong>{dashboard.totalSpent.toLocaleString("zh-TW")} 元</strong>
            </div>
            <div className="metric-card">
              <span>概算科目數</span>
              <strong>{dashboard.budgetItemCount} 項</strong>
            </div>
          </div>
        </article>

        <article className="card span-5">
          <div className="section-head">
            <div>
              <h3>目前系統狀態</h3>
              <p className="section-copy">這些模組已經正式接到資料庫。</p>
            </div>
          </div>
          <div className="activity-list">
            <div className="activity-item">
              <div className="activity-head">
                <strong>已完成</strong>
                <span className="status-tag ok">正式化</span>
              </div>
              <span className="muted">登入、角色辨識、計畫/子計畫、概算表、支出入帳、首頁統計</span>
            </div>
            <div className="activity-item">
              <div className="activity-head">
                <strong>下一步</strong>
                <span className="status-tag watch">施工中</span>
              </div>
              <span className="muted">重新解析、角色管理頁、成員指派、真實操作紀錄 audit logs</span>
            </div>
          </div>
        </article>

        <article className="card span-8">
          <div className="section-head">
            <div>
              <h3>子計畫執行率</h3>
              <p className="section-copy">依目前資料庫中的預算與支出統計，每次刷新都會更新。</p>
            </div>
          </div>
          <div className="progress-list">
            {rankedSubprojects.length === 0 ? (
              <div className="empty-state">尚未有可統計的子計畫資料。</div>
            ) : (
              rankedSubprojects.map((subproject) => (
                <div key={subproject.id} className="progress-item">
                  <div className="progress-head">
                    <div>
                      <strong>{subproject.name}</strong>
                      <div className="muted">{subproject.projectName}</div>
                    </div>
                    <div>
                      <strong>{subproject.utilization.toFixed(1)}%</strong>
                      <div className="muted">{subproject.expenseCount} 筆支出</div>
                    </div>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${Math.min(subproject.utilization, 100)}%` }} />
                  </div>
                  <div className="muted" style={{ marginTop: "8px" }}>
                    {subproject.spent.toLocaleString("zh-TW")} / {subproject.budget.toLocaleString("zh-TW")} 元
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="card span-4">
          <div className="section-head">
            <div>
              <h3>最近支出</h3>
              <p className="section-copy">先以最近入帳資料作為首頁動態，之後再接完整 audit logs。</p>
            </div>
          </div>
          <div className="activity-list">
            {dashboard.recentExpenses.length === 0 ? (
              <div className="empty-state">目前尚未有支出紀錄。</div>
            ) : (
              dashboard.recentExpenses.map((expense) => (
                <div key={expense.id} className="activity-item">
                  <div className="activity-head">
                    <strong>{Number(expense.amount).toLocaleString("zh-TW")} 元</strong>
                    <span className="muted">{new Date(expense.created_at).toLocaleString("zh-TW")}</span>
                  </div>
                  <div>{expense.summary || "未填寫摘要"}</div>
                  <div className="muted" style={{ marginTop: "8px" }}>
                    {expense.raw_note || "未保留原始敘述"}
                  </div>
                </div>
              ))
            )}
          </div>
        </article>
      </section>
    </AppShell>
  );
}
