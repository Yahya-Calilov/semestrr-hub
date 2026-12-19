import { Icon } from "@/lib/icons";

export function SetupNotice() {
  return (
    <>
      <div className="login__brand">
        <div className="sb-mark" aria-hidden="true">
          <Icon name="cap" size={16} />
        </div>
        <div>
          <div className="sb-brand__name">SemestrHub</div>
          <div className="sb-brand__sub">Quraşdırma tələb olunur</div>
        </div>
      </div>
      <div className="login__h">Supabase konfiqurasiyası yoxdur</div>
      <p className="login__p">
        Tətbiqi işə salmaq üçün <b>.env.local</b> faylında aşağıdakı dəyərləri
        təyin edin:
      </p>
      <pre
        className="mono"
        style={{
          marginTop: 12,
          padding: 10,
          border: "1px solid var(--border)",
          borderRadius: 6,
          background: "var(--surface-2)",
          overflowX: "auto",
          fontSize: 11.5,
          lineHeight: 1.7,
        }}
      >
        {`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...`}
      </pre>
      <div className="login__note">
        Sonra <b>supabase/migrations/0001_init.sql</b> faylını Supabase SQL
        Editor-də işlədin və dev serveri yenidən başladın. Ətraflı: README.md.
      </div>
    </>
  );
}
