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
            正式版將使用 Supabase Auth 管理帳號登入，並結合計畫 / 子計畫層級權限，確保每位人員只看到自己該看的資料。
          </p>
          <div className="activity-list" style={{ marginTop: "22px" }}>
            <div className="activity-item">
              <strong>目前狀態</strong>
              <div className="muted">
                {configured ? "已偵測到 Supabase 環境變數，可直接測試登入。" : "尚未設定 Supabase 環境變數，登入按鈕會提示先完成設定。"}
              </div>
            </div>
            <div className="activity-item">
              <strong>適用對象</strong>
              <div className="muted">系統管理員、計畫管理者、子計畫負責人、執行人員、檢視者</div>
            </div>
            <div className="activity-item">
              <strong>接下來會串接</strong>
              <div className="muted">Supabase 資料表、角色權限、Row Level Security 與操作紀錄</div>
            </div>
          </div>
        </article>

        <article className="stack" style={{ justifyContent: "center" }}>
          <div>
            <h2 style={{ margin: 0 }}>帳號登入</h2>
            <p className="section-copy">先提供 Email / Password 基本登入，後續可再加學校單一登入或邀請制。</p>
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
                <h3 style={{ margin: 0 }}>建立測試帳號</h3>
                <p className="section-copy">目前先保留基本註冊流程，正式版可改成管理者邀請制。</p>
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
                註冊帳號
              </button>
            </div>
          </form>
        </article>
      </section>
    </main>
  );
}
