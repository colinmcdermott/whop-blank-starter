import { getSession } from "@/lib/auth";

export default async function Home() {
  let session = null;
  try { session = await getSession(); } catch { /* DB not ready yet */ }

  return (
    <main style={{ maxWidth: 600, margin: "0 auto", padding: "80px 24px", textAlign: "center" }}>
      <h1 style={{ fontSize: 36, fontWeight: 700, marginBottom: 12 }}>My Whop App</h1>
      <p style={{ color: "#71717a", marginBottom: 32 }}>
        Built with <a href="https://www.npmjs.com/package/whop-kit" style={{ color: "#2563eb" }}>whop-kit</a>
      </p>

      {session ? (
        <div>
          <p style={{ marginBottom: 16 }}>Welcome back, {session.name || session.email || "user"}!</p>
          <a
            href="/dashboard"
            style={{ display: "inline-block", background: "#18181b", color: "white", padding: "10px 24px", borderRadius: 8, textDecoration: "none", marginRight: 8 }}
          >
            Dashboard
          </a>
          <a
            href="/api/auth/logout"
            style={{ display: "inline-block", color: "#71717a", padding: "10px 24px", textDecoration: "none" }}
          >
            Sign out
          </a>
        </div>
      ) : (
        <a
          href="/api/auth/login"
          style={{ display: "inline-block", background: "#18181b", color: "white", padding: "12px 32px", borderRadius: 8, textDecoration: "none", fontWeight: 500 }}
        >
          Sign in with Whop
        </a>
      )}
    </main>
  );
}
