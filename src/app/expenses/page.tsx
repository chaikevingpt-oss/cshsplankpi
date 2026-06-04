import { AppShell } from "@/components/app-shell";
import { createExpenseRecord, getExpenseFormData } from "@/app/expenses/actions";
import { getCurrentSessionProfile } from "@/lib/auth";
import { flattenSubprojects } from "@/lib/budget-data";
import { parseExpenseInput } from "@/lib/expense-parser";

type ExpensesPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ExpensesPage({ searchParams }: ExpensesPageProps) {
  const { roles } = await getCurrentSessionProfile();
  const canManageExpenses = roles.some((role) =>
    ["system_admin", "project_manager", "subproject_owner", "executor"].includes(role)
  );

  const { projects, budgetItems, expenses } = await getExpenseFormData();
  const subprojects = flattenSubprojects(projects);
  const params = (await searchParams) ?? {};

  const success = getParam(params.success);
  const error = getParam(params.error);
  const selectedSubprojectId = getParam(params.subprojectId) ?? subprojects[0]?.id ?? "";
  const selectedSubproject = subprojects.find((item) => item.id === selectedSubprojectId) ?? subprojects[0] ?? null;
  const selectedProject = projects.find((project) => project.id === selectedSubproject?.projectId) ?? null;
  const note = getParam(params.note) ?? "";

  const parsed = note && selectedSubproject
    ? parseExpenseInput(note, budgetItems, selectedSubproject.id)
    : null;

  const scopedBudgetItems = budgetItems.filter((item) => item.subproject_id === selectedSubproject?.id);
  const scopedExpenses = expenses.filter((item) => item.subproject_id === selectedSubproject?.id);

  return (
    <AppShell
      title="支出登錄"
      description="這一頁已接到 Supabase 真資料，可依子計畫登錄支出、解析內容並確認入帳。"
      activePath="/expenses"
    >
      <div className="two-col">
        <section className="card">
          <div className="section-head">
            <div>
              <h2>支出輸入流程</h2>
              <p className="section-copy">先選子計畫，再輸入自然語句；系統會先解析，確認後才正式寫入 `expenses`。</p>
            </div>
          </div>

          {success ? (
            <div className="activity-item" style={{ marginBottom: "16px", borderColor: "rgba(79,140,104,0.24)" }}>
              <span className="status-tag ok">成功</span>
              <div style={{ marginTop: "8px" }}>{success}</div>
            </div>
          ) : null}
          {error ? (
            <div className="activity-item" style={{ marginBottom: "16px", borderColor: "rgba(184,79,44,0.24)" }}>
              <span className="status-tag alert">錯誤</span>
              <div style={{ marginTop: "8px" }}>{error}</div>
            </div>
          ) : null}

          {!canManageExpenses ? (
            <div className="empty-state">你目前沒有登錄支出的權限。</div>
          ) : subprojects.length === 0 ? (
            <div className="empty-state">請先建立計畫、子計畫與概算表科目，再進行支出登錄。</div>
          ) : (
            <div className="stack">
              <form method="get" action="/expenses" className="card">
                <div className="stack">
                  <label>
                    選擇子計畫
                    <select name="subprojectId" defaultValue={selectedSubproject?.id}>
                      {subprojects.map((subproject) => (
                        <option key={subproject.id} value={subproject.id}>
                          {subproject.projectName}｜{subproject.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    原始敘述
                    <textarea
                      name="note"
                      defaultValue={note}
                      placeholder="例如：2026年6月2日中午召開課程發展委員會，29份餐盒，每個餐盒120元"
                    />
                  </label>
                  <div className="button-row">
                    <button type="submit">先解析支出</button>
                  </div>
                </div>
              </form>

              {parsed && selectedSubproject && selectedProject ? (
                <form action={createExpenseRecord} className="card">
                  <div className="stack">
                    <div className="section-head">
                      <div>
                        <h3 style={{ margin: 0 }}>待確認解析結果</h3>
                        <p className="section-copy">如果判讀不準，可以直接人工修正後再入帳。</p>
                      </div>
                    </div>
                    <input type="hidden" name="projectId" value={selectedProject.id} />
                    <input type="hidden" name="subprojectId" value={selectedSubproject.id} />
                    <input type="hidden" name="rawNote" value={note} />
                    <input type="hidden" name="parsedResult" value={JSON.stringify(parsed)} />
                    <input
                      type="hidden"
                      name="finalResult"
                      value={JSON.stringify({
                        subprojectId: selectedSubproject.id,
                        budgetItemId: parsed.budgetItemId,
                        amount: parsed.amount,
                        summary: parsed.summary
                      })}
                    />
                    <div className="field-grid">
                      <label>
                        日期
                        <input name="expenseDate" type="date" defaultValue={parsed.date} required />
                      </label>
                      <label>
                        建議科目
                        <select name="budgetItemId" defaultValue={parsed.budgetItemId}>
                          <option value="">未分類</option>
                          {scopedBudgetItems.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.code ? `${item.code}｜` : ""}{item.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        金額
                        <input name="amount" type="number" min="0" step="1" defaultValue={parsed.amount} required />
                      </label>
                      <label>
                        摘要
                        <input name="summary" defaultValue={parsed.summary} />
                      </label>
                    </div>
                    <div className="activity-item">
                      <strong>解析說明</strong>
                      <div className="muted" style={{ marginTop: "8px" }}>{parsed.reason}</div>
                    </div>
                    <div className="button-row">
                      <button type="submit">確認入帳</button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="empty-state">輸入支出敘述並按「先解析支出」後，這裡會顯示待確認結果。</div>
              )}
            </div>
          )}
        </section>

        <section className="card">
          <div className="section-head">
            <div>
              <h2>目前支出明細</h2>
              <p className="section-copy">
                {selectedSubproject
                  ? `${selectedSubproject.projectName}｜${selectedSubproject.name}`
                  : "請先建立子計畫"}
              </p>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>日期</th>
                  <th>金額</th>
                  <th>摘要</th>
                  <th>原始敘述</th>
                </tr>
              </thead>
              <tbody>
                {scopedExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="muted">
                      這個子計畫目前尚未有支出紀錄。
                    </td>
                  </tr>
                ) : (
                  scopedExpenses.map((item) => (
                    <tr key={item.id}>
                      <td>{item.expense_date}</td>
                      <td>{Number(item.amount).toLocaleString("zh-TW")} 元</td>
                      <td>{item.summary || "未填寫"}</td>
                      <td>{item.raw_note || "未保留"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
