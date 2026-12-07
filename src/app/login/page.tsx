import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { AUTH_COOKIE, sessionToken } from "@/lib/auth";
import { Logo } from "@/components/Logo";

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
    <div className="grid min-h-[calc(100vh-8rem)] items-stretch gap-4 md:grid-cols-2">
      <div className="hidden flex-col justify-center md:flex">
        <div className="aspect-[604/433] w-full rounded-[32px]" style={{ background: "#2B3A55 url(/brand/motion.jpg) center / cover" }} role="img" aria-label="Arc" />
        <div className="kicker mt-6">Founding partnerships</div>
        <div className="mt-2 max-w-md text-2xl font-light leading-snug tracking-[-0.02em] text-ink">Source, negotiate and grow the partners who bring members to Arc.</div>
      </div>
      <div className="flex flex-col justify-center px-2 md:px-12">
        <Logo />
        <h1 className="mt-10 text-4xl md:text-5xl">
          <span className="text-taupe">Welcome</span> back
        </h1>
        <form action={login} className="mt-8 max-w-sm space-y-4">
          <input type="hidden" name="next" value={next ?? "/"} />
          <div>
            <label className="label">Password</label>
            <input name="password" type="password" autoFocus className="input" />
          </div>
          {error && <p className="text-sm text-bad">That password didn&apos;t match.</p>}
          <button className="btn-primary w-full">Sign in</button>
        </form>
      </div>
    </div>
  );
}
