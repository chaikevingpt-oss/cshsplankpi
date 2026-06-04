import { AppShell } from "@/components/app-shell";
import {
  assignMembership,
  createProject,
  createSubproject,
  deleteMembership
} from "@/app/projects/actions";
import { getCurrentSessionProfile } from "@/lib/auth";
import { getMembershipManagementData } from "@/lib/member-data";
import { getProjectsWithSubprojects } from "@/lib/project-data";
import { appRoles, getRoleLabel, type AppRole } from "@/lib/roles";

type ProjectsPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getScopeLabel(membership: {
  role: AppRole;
  project: { name: string } | null;
  subproject: { name: string } | null;
}) {
  if (membership.role === "system_admin") {
    return "全平台";
  }

  if (membership.subproject) {
    return membership.project
      ? `${membership.project.name} / ${membership.subproject.name}`
      : membership.subproject.name;
  }

  if (membership.project) {
    return membership.project.name;
  }

  return "未指定";
}

export default async function ProjectsPage({ searchParams }: ProjectsPageProps) {
  const { primaryRole, roles, user } = await getCurrentSessionProfile();
  const isSystemAdmin = roles.includes("system_admin");
  const projectRows = await getProjectsWithSubprojects();
  const membershipData = isSystemAdmin
    ? await getMembershipManagementData()
    : { users: [], memberships: [] };
  const params = (await searchParams) ?? {};
  const success = getParam(params.success);
  const error = getParam(params.error);
  const { users, memberships } = membershipData;

  return (
    <AppShell
      title="計畫與權限"
      description="這一頁已經進入正式管理流程：除了計畫與子計畫，系統管理員也能開始指派成員角色，讓多人登入後依權限分工。"
      activePath="/projects"
    >
      <div className="two-col">
        <section className="card">
          <div className="section-head">
            <div>
              <h2>計畫清單</h2>
              <p className="section-copy">這一頁已開始直接讀取 Supabase 的 `projects` 與 `subprojects`。</p>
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
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>計畫名稱</th>
                  <th>年度</th>
                  <th>主責單位</th>
                  <th>子計畫</th>
                  <th>狀態</th>
                </tr>
              </thead>
              <tbody>
                {projectRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="muted">
                      目前尚未建立任何計畫。
                    </td>
                  </tr>
                ) : projectRows.map((project) => (
                  <tr key={project.id}>
                    <td>{project.name}</td>
                    <td>{project.school_year || "未填寫"}</td>
                    <td>{project.owner_unit || "未填寫"}</td>
                    <td>{project.subprojects?.length ?? 0} 個</td>
                    <td>{project.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="stack" style={{ marginTop: "18px" }}>
            <div className="section-head">
              <div>
                <h3>子計畫清單</h3>
                <p className="section-copy">讓系統管理員先確認總計畫底下的子計畫架構。</p>
              </div>
            </div>
            <div className="activity-list">
              {projectRows.length === 0 ? (
                <div className="empty-state">建立第一個計畫後，子計畫會顯示在這裡。</div>
              ) : (
                projectRows.map((project) => (
                  <div key={project.id} className="activity-item">
                    <div className="activity-head">
                      <strong>{project.name}</strong>
                      <span className="muted">{project.school_year || "未填年度"}</span>
                    </div>
                    {project.subprojects?.length ? (
                      <div className="stack">
                        {project.subprojects.map((subproject) => (
                          <div key={subproject.id}>
                            <strong>{subproject.name}</strong>
                            <div className="muted">{subproject.description || "尚未填寫說明"}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="muted">尚未建立子計畫</div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="card">
          <div className="section-head">
            <div>
              <h2>角色權限骨架</h2>
              <p className="section-copy">目前已開始讀取 Supabase memberships，這一頁會成為管理者的主要入口。</p>
            </div>
          </div>
          <div className="activity-list">
            <div className="activity-item">
              <div className="activity-head">
                <strong>目前登入帳號</strong>
                <span className={`status-tag ${isSystemAdmin ? "ok" : "watch"}`}>
                  {isSystemAdmin ? "已具 system_admin" : "尚未具管理者"}
                </span>
              </div>
              <span className="muted">
                {user?.email} ・ 主要角色：{getRoleLabel(primaryRole)}
              </span>
            </div>
            <div className="activity-item">
              <div className="activity-head">
                <strong>系統管理員</strong>
                <span className="status-tag ok">全域</span>
              </div>
              <span className="muted">管理帳號、所有計畫、權限配置與系統設定。</span>
            </div>
            <div className="activity-item">
              <div className="activity-head">
                <strong>計畫管理者</strong>
                <span className="status-tag watch">計畫層</span>
              </div>
              <span className="muted">可管理單一計畫底下的子計畫、成員與統計。</span>
            </div>
            <div className="activity-item">
              <div className="activity-head">
                <strong>下一個要接的功能</strong>
                <span className="status-tag watch">子計畫層</span>
              </div>
              <span className="muted">依角色決定是否可建立計畫、匯入概算表、登錄支出、審核或僅瀏覽。</span>
            </div>
          </div>

          <div className="stack" style={{ marginTop: "20px" }}>
            <div className="section-head">
              <div>
                <h3>系統管理員施工區</h3>
                <p className="section-copy">這裡開始提供真正可操作的管理功能。</p>
              </div>
            </div>

            {!isSystemAdmin ? (
              <div className="empty-state">你目前不是 `system_admin`，因此無法使用建立計畫與子計畫功能。</div>
            ) : (
              <>
                <form action={createProject} className="card">
                  <div className="stack">
                    <h3 style={{ margin: 0 }}>新增計畫</h3>
                    <div className="field-grid">
                      <label>
                        計畫名稱
                        <input name="name" placeholder="例如：115學年度 AI 推動計畫" required />
                      </label>
                      <label>
                        學年度
                        <input name="schoolYear" placeholder="例如：2026" />
                      </label>
                    </div>
                    <label>
                      主責單位
                      <input name="ownerUnit" placeholder="例如：教務處" />
                    </label>
                    <label>
                      說明
                      <textarea name="description" placeholder="計畫簡要說明" />
                    </label>
                    <div className="button-row">
                      <button type="submit">建立計畫</button>
                    </div>
                  </div>
                </form>

                <form action={createSubproject} className="card">
                  <div className="stack">
                    <h3 style={{ margin: 0 }}>新增子計畫</h3>
                    <label>
                      所屬計畫
                      <select name="projectId" required defaultValue="">
                        <option value="" disabled>
                          請選擇計畫
                        </option>
                        {projectRows.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      子計畫名稱
                      <input name="name" placeholder="例如：教師研習子計畫" required />
                    </label>
                    <label>
                      說明
                      <textarea name="description" placeholder="子計畫簡要說明" />
                    </label>
                    <div className="button-row">
                      <button type="submit">建立子計畫</button>
                    </div>
                  </div>
                </form>

                <form action={assignMembership} className="card">
                  <div className="stack">
                    <h3 style={{ margin: 0 }}>指派成員角色</h3>
                    <div className="muted">
                      先讓同仁到 `/login` 註冊帳號，再由系統管理員在這裡指定角色與可操作範圍。
                    </div>
                    <label>
                      帳號
                      <select name="userId" required defaultValue="">
                        <option value="" disabled>
                          請選擇已註冊帳號
                        </option>
                        {users.map((memberUser) => (
                          <option key={memberUser.id} value={memberUser.id}>
                            {memberUser.email}
                            {memberUser.display_name ? ` ・ ${memberUser.display_name}` : ""}
                            {memberUser.is_active ? "" : "（停用）"}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="field-grid">
                      <label>
                        角色
                        <select name="role" required defaultValue="">
                          <option value="" disabled>
                            請選擇角色
                          </option>
                          {appRoles.map((role) => (
                            <option key={role} value={role}>
                              {getRoleLabel(role)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        計畫範圍
                        <select name="projectId" defaultValue="">
                          <option value="">全域或稍後由子計畫帶入</option>
                          {projectRows.map((project) => (
                            <option key={project.id} value={project.id}>
                              {project.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label>
                      子計畫範圍
                      <select name="subprojectId" defaultValue="">
                        <option value="">不指定子計畫</option>
                        {projectRows.map((project) => (
                          <optgroup key={project.id} label={project.name}>
                            {(project.subprojects ?? []).map((subproject) => (
                              <option key={subproject.id} value={subproject.id}>
                                {subproject.name}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </label>
                    <div className="empty-state" style={{ padding: "14px 16px" }}>
                      `系統管理員` 不需指定範圍；`計畫管理者` 請指定計畫；`子計畫負責人` 請指定子計畫；`執行人員` 與 `檢視者` 可指到計畫或子計畫。
                    </div>
                    <div className="button-row">
                      <button type="submit">新增角色指派</button>
                    </div>
                  </div>
                </form>
              </>
            )}
          </div>
        </section>
      </div>

      <section className="card" style={{ marginTop: "20px" }}>
        <div className="section-head">
          <div>
            <h2>成員與權限清單</h2>
            <p className="section-copy">這裡直接顯示目前已註冊帳號、已指派角色與作用範圍，方便你檢查多人協作是否配置正確。</p>
          </div>
        </div>
        {!isSystemAdmin ? (
          <div className="empty-state">你目前不是 `system_admin`，因此只能檢視自己的角色骨架，無法查看完整成員管理清單。</div>
        ) : (
          <div className="dashboard-grid">
            <section className="card span-4">
              <div className="section-head">
                <div>
                  <h3>已註冊帳號</h3>
                  <p className="section-copy">同仁先完成註冊，這裡才會出現可指派對象。</p>
                </div>
              </div>
              <div className="activity-list">
                {users.length === 0 ? (
                  <div className="empty-state">目前還沒有任何已註冊帳號。</div>
                ) : (
                  users.map((memberUser) => (
                    <div key={memberUser.id} className="activity-item">
                      <div className="activity-head">
                        <strong>{memberUser.display_name || memberUser.email || "未命名使用者"}</strong>
                        <span className={`status-tag ${memberUser.is_active ? "ok" : "alert"}`}>
                          {memberUser.is_active ? "可用" : "停用"}
                        </span>
                      </div>
                      <div className="muted">{memberUser.email}</div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="card span-8">
              <div className="section-head">
                <div>
                  <h3>已指派角色</h3>
                  <p className="section-copy">同一位使用者可以有多個角色與不同作用範圍，例如同時是某計畫管理者與另一子計畫執行人員。</p>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>帳號</th>
                      <th>角色</th>
                      <th>範圍</th>
                      <th>建立時間</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberships.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="muted">
                          目前尚未建立任何角色指派。
                        </td>
                      </tr>
                    ) : (
                      memberships.map((membership) => (
                        <tr key={membership.id}>
                          <td>
                            <strong>{membership.user?.display_name || membership.user?.email || "未知帳號"}</strong>
                            <div className="muted">{membership.user?.email || membership.user_id}</div>
                          </td>
                          <td>{getRoleLabel(membership.role)}</td>
                          <td>{getScopeLabel(membership)}</td>
                          <td>{new Date(membership.created_at).toLocaleDateString("zh-TW")}</td>
                          <td>
                            <form action={deleteMembership}>
                              <input type="hidden" name="membershipId" value={membership.id} />
                              <button type="submit" className="ghost-button">
                                移除角色
                              </button>
                            </form>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </section>
    </AppShell>
  );
}
