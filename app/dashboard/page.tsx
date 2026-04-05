import { requireSession } from "@/lib/auth";

export default async function DashboardPage() {
  const session = await requireSession();

  return (
    <main style={{ maxWidth: 600, margin: "0 auto", padding: "48px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
        <h1 style={{ fontSize: 24, fontWeight: 600 }}>Dashboard</h1>
        <a href="/api/auth/logout" style={{ color: "#ef4444", textDecoration: "none", fontSize: 14 }}>
          Sign out
        </a>
      </div>

      <div style={{ background: "#f4f4f5", borderRadius: 12, padding: 24, marginBottom: 24 }}>
        <p style={{ fontSize: 12, color: "#71717a", textTransform: "uppercase", marginBottom: 4 }}>Signed in as</p>
        <p style={{ fontSize: 18, fontWeight: 600 }}>{session.name || session.email || session.whopUserId}</p>
        <p style={{ fontSize: 14, color: "#71717a", marginTop: 4 }}>Plan: {session.plan}</p>
      </div>

      <div style={{ border: "1px solid #e4e4e7", borderRadius: 12, padding: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Start building</h2>
        <p style={{ fontSize: 14, color: "#71717a", lineHeight: 1.6 }}>
          This is your blank canvas. Edit <code style={{ background: "#f4f4f5", padding: "2px 6px", borderRadius: 4 }}>app/dashboard/page.tsx</code> to
          build your app. Authentication, sessions, and webhooks are already wired up via whop-kit.
        </p>
      </div>
    </main>
  );
}
