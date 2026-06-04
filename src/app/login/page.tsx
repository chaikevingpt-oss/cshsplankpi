import { signIn, signUp } from "@/app/login/actions";
import { hasSupabaseEnv } from "@/lib/supabase/env";

type LoginPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(
  value: string | string[] | undefined
) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = (await searchParams) ?? {};
  const next = getParam(params.next) ?? "/";
  const success = getParam(params.success);
  const error = getParam(params.error);
  const configured = hasSupabaseEnv();
  const helperMessage = configured
    ? "請使用學校或專案已開通的帳號登入。"
    : "系統尚在設定中，請先由管理者完成環境設定。";

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "24px"
      }}
    >
      <section
        className="card"
        style={{
          width: "100%",
          maxWidth: "1080px",
          display: "grid",
          gridTemplateColumns: "1.1fr 0.9fr",
          gap: "20px"
        }}
      >
        <article
          style={{
            borderRadius: "24px",
            padding: "28px",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.95), rgba(242,227,209,0.92))",
            border: "1px solid rgba(122, 58, 31, 0.1)"
          }}
        >
          <p className="brand-overline">School Budget Platform</p>
          <h1 className="page-title">登入計畫經費執行平台</h1>
          <p className="page-copy">
            集中管理計畫、子計畫、概算表與支出紀錄，讓執行進度、經費使用與權限分工一目了然。
          </p>
          <div className="activity-list" style={{ marginTop: "22px" }}>
            <div className="activity-item">
              <strong>即時儀表板</strong>
              <div className="muted">快速掌握總預算、已執行金額、子計畫進度與最新支出。</div>
            </div>
            <div className="activity-item">
              <strong>權限分工</strong>
              <div className="muted">依角色控管可視範圍與操作功能，避免資料混亂與誤編。</div>
            </div>
            <div className="activity-item">
              <strong>支出登錄</strong>
              <div className="muted">支援自然語句登錄、人工修訂與分類到正確經費科目。</div>
            </div>
          </div>
        </article>

        <article className="stack" style={{ justifyContent: "center" }}>
          <div>
            <h2 style={{ margin: 0 }}>帳號登入</h2>
            <p className="section-copy">{helperMessage}</p>
          </div>

          {success ? (
            <div className="activity-item" style={{ borderColor: "rgba(79,140,104,0.28)" }}>
              <span className="status-tag ok">成功</span>
              <div style={{ marginTop: "10px" }}>{success}</div>
            </div>
          ) : null}

          {error ? (
            <div className="activity-item" style={{ borderColor: "rgba(184,79,44,0.28)" }}>
              <span className="status-tag alert">錯誤</span>
              <div style={{ marginTop: "10px" }}>{error}</div>
            </div>
          ) : null}

          <form action={signIn} className="card">
            <div className="stack">
              <input type="hidden" name="next" value={next} />
              <label>
                Email
                <input type="email" name="email" placeholder="name@school.edu.tw" required />
              </label>
              <label>
                密碼
                <input type="password" name="password" placeholder="請輸入密碼" required />
              </label>
              <button type="submit">登入</button>
            </div>
          </form>

          <form action={signUp} className="card">
            <div className="stack">
              <div>
                <h3 style={{ margin: 0 }}>申請帳號</h3>
                <p className="section-copy">首次使用時可先建立帳號，再由系統管理員指派角色與使用範圍。</p>
              </div>
              <label>
                Email
                <input type="email" name="email" placeholder="name@school.edu.tw" required />
              </label>
              <label>
                密碼
                <input type="password" name="password" placeholder="至少 6 碼" required minLength={6} />
              </label>
              <button type="submit" className="ghost-button">
                建立帳號
              </button>
            </div>
          </form>
        </article>
      </section>
    </main>
  );
}
