import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AUTH_COOKIE, sessionToken } from "@/lib/auth";

async function login(fd: FormData) {
  "use server";
  const password = process.env.APP_PASSWORD ?? "";
  const next = String(fd.get("next") || "/");
  if (!password || fd.get("password") === password) {
    (await cookies()).set(AUTH_COOKIE, await sessionToken(password), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });
    redirect(next.startsWith("/") ? next : "/");
  }
  redirect(`/login?error=1&next=${encodeURIComponent(next)}`);
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  return (
    <div className="mx-auto mt-24 max-w-sm">
      <div className="mb-6 text-2xl font-bold text-ink">
        Arc <span className="text-sm font-medium text-muted">Partner OS</span>
      </div>
      <form action={login} className="card space-y-4">
        <input type="hidden" name="next" value={next ?? "/"} />
        <div>
          <label className="label">Password</label>
          <input name="password" type="password" autoFocus className="input" />
        </div>
        {error && <p className="text-sm text-bad">That password didn&apos;t match.</p>}
        <button className="btn-primary w-full">Sign in</button>
      </form>
    </div>
  );
}
