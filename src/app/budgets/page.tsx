import { AppShell } from "@/components/app-shell";
import {
  createBudgetItem,
  deleteBudgetItem,
  importBudgetItems,
  updateBudgetItem
} from "@/app/budgets/actions";
import { getCurrentSessionProfile } from "@/lib/auth";
import { flattenSubprojects, getBudgetPageData } from "@/lib/budget-data";

type BudgetsPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function BudgetsPage({ searchParams }: BudgetsPageProps) {
  const { roles } = await getCurrentSessionProfile();
  const isSystemAdmin = roles.includes("system_admin");
  const { projects, budgetItems } = await getBudgetPageData();
  const subprojects = flattenSubprojects(projects);
  const params = (await searchParams) ?? {};
  const success = getParam(params.success);
  const error = getParam(params.error);
  const selectedSubprojectId = getParam(params.subprojectId) ?? subprojects[0]?.id ?? "";
  const selectedSubproject = subprojects.find((item) => item.id === selectedSubprojectId) ?? subprojects[0] ?? null;
  const currentBudgetItems = budgetItems.filter((item) => item.subproject_id === selectedSubproject?.id);

  return (
    <AppShell
      title="概算表管理"
      description="這一頁已開始接 Supabase 真資料，讓你可以依子計畫建立與匯入概算表。"
      activePath="/budgets"
    >
      <div className="two-col">
        <section className="card">
          <div className="section-head">
            <div>
              <h2>建立或匯入科目</h2>
              <p className="section-copy">目前已可寫入 `budget_items`，下一步會再補匯入前預覽與重複檢查。</p>
            </div>
            <div className="tag">{selectedSubproject?.name ?? "尚未建立子計畫"}</div>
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

          {!isSystemAdmin ? (
            <div className="empty-state">目前只有 `system_admin` 可建立與匯入概算表科目。</div>
          ) : subprojects.length === 0 ? (
            <div className="empty-state">請先到 `/projects` 建立計畫與子計畫，再回來建立概算表。</div>
          ) : (
            <div className="stack">
              <form method="get" action="/budgets" className="card">
                <div className="stack">
                  <div className="field-grid">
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
                  </div>
                  <div className="button-row">
                    <button type="submit" className="ghost-button">
                      切換子計畫
                    </button>
                  </div>
                </div>
              </form>

              <form action={createBudgetItem} className="card">
                <div className="stack">
                  <h3 style={{ margin: 0 }}>新增單筆科目</h3>
                  <input type="hidden" name="subprojectId" value={selectedSubproject?.id ?? ""} />
                  <div className="field-grid three">
                    <label>
                      編號
                      <input name="code" placeholder="例如：A-01" />
                    </label>
                    <label>
                      科目名稱
                      <input name="name" placeholder="例如：膳費" required />
                    </label>
                    <label>
                      經費額度
                      <input name="amount" type="number" min="0" step="1" placeholder="例如：15000" required />
                    </label>
                  </div>
                  <label>
                    用途說明
                    <textarea name="purpose" placeholder="例如：會議餐盒與工作坊餐食" />
                  </label>
                  <label>
                    關鍵字
                    <input name="keywords" placeholder="例如：餐盒, 便當, 午餐" />
                  </label>
                  <div className="button-row">
                    <button type="submit">新增科目</button>
                  </div>
                </div>
              </form>

              <form action={importBudgetItems} className="card">
                <div className="stack">
                  <h3 style={{ margin: 0 }}>批次匯入科目</h3>
                  <input type="hidden" name="subprojectId" value={selectedSubproject?.id ?? ""} />
                  <label>
                    匯入內容
                    <textarea
                      name="importText"
                      defaultValue={"編號\t科目名稱\t經費額度\t用途說明\nA-01\t膳費\t15000\t會議餐盒與工作坊餐食"}
                    />
                  </label>
                  <div className="button-row">
                    <button type="submit">批次匯入科目</button>
                  </div>
                  <div className="empty-state">
                    目前支援貼上 Excel 複製內容、CSV 或 Tab 分隔資料。下一步會補匯入前預覽與錯誤列提示。
                  </div>
                </div>
              </form>
            </div>
          )}
        </section>

        <section className="card">
          <div className="section-head">
            <div>
              <h2>目前概算表</h2>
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
                  <th>編號</th>
                  <th>科目名稱</th>
                  <th>額度</th>
                  <th>用途</th>
                  <th>狀態</th>
                </tr>
              </thead>
              <tbody>
                {currentBudgetItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="muted">
                      這個子計畫尚未建立概算表科目。
                    </td>
                  </tr>
                ) : currentBudgetItems.map((item) => (
                  <tr key={item.id}>
                    <td>{item.code || "未填"}</td>
                    <td>{item.name}</td>
                    <td>{Number(item.amount).toLocaleString("zh-TW")} 元</td>
                    <td>{item.purpose || "未填寫"}</td>
                    <td><span className="status-tag ok">已建檔</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {isSystemAdmin && selectedSubproject ? (
            <div className="stack" style={{ marginTop: "20px" }}>
              <div className="section-head">
                <div>
                  <h3>編輯既有科目</h3>
                  <p className="section-copy">可直接修改編號、名稱、額度、用途與關鍵字，也可刪除科目。</p>
                </div>
              </div>
              {currentBudgetItems.length === 0 ? (
                <div className="empty-state">目前沒有可編輯的科目。</div>
              ) : (
                <div className="activity-list">
                  {currentBudgetItems.map((item) => (
                    <div key={item.id} className="card">
                      <form action={updateBudgetItem}>
                        <div className="stack">
                          <input type="hidden" name="id" value={item.id} />
                          <input type="hidden" name="subprojectId" value={selectedSubproject.id} />
                          <div className="field-grid three">
                            <label>
                              編號
                              <input name="code" defaultValue={item.code ?? ""} />
                            </label>
                            <label>
                              科目名稱
                              <input name="name" defaultValue={item.name} required />
                            </label>
                            <label>
                              經費額度
                              <input
                                name="amount"
                                type="number"
                                min="0"
                                step="1"
                                defaultValue={Number(item.amount)}
                                required
                              />
                            </label>
                          </div>
                          <label>
                            用途說明
                            <textarea name="purpose" defaultValue={item.purpose ?? ""} />
                          </label>
                          <label>
                            關鍵字
                            <input name="keywords" defaultValue={item.keywords.join(", ")} />
                          </label>
                          <div className="button-row">
                            <button type="submit">儲存修改</button>
                          </div>
                        </div>
                      </form>
                      <form action={deleteBudgetItem} style={{ marginTop: "12px" }}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="subprojectId" value={selectedSubproject.id} />
                        <div className="button-row">
                          <button type="submit" className="ghost-button">
                            刪除科目
                          </button>
                        </div>
                      </form>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}
