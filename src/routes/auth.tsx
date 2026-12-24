import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { Mood } from "@/components/Mood";
import { MoodMix } from "@/components/MoodMix";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in to Grateful" },
      {
        name: "description",
        content: "Sign in to your daily gratitude journal with an email code or Google.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    authClient.getSession().then(({ data }) => {
      if (data?.user) navigate({ to: "/" });
    });
  }, [navigate]);

  async function signInWithGoogle() {
    setGoogleBusy(true);
    setError(null);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: window.location.origin,
    });
    if (error) {
      setError("Could not sign in with Google. Please try again.");
      setGoogleBusy(false);
    }
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setError(null);
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email: email.trim(),
      type: "sign-in",
    });
    setBusy(false);
    if (error) {
      setError(error.message ?? "Could not send the code. Please try again.");
    } else {
      setCode("");
      setStep("code");
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.emailOtp({ email: email.trim(), otp: code.trim() });
    if (error) {
      setError("That code is wrong or has expired.");
      setBusy(false);
      return;
    }
    navigate({ to: "/" });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col">
      <div className="relative h-[42dvh] min-h-72 overflow-hidden rounded-b-[2.5rem]">
        <MoodMix counts={[1, 2, 3, 6, 4]} aspect={1.1} />
        <div className="relative flex items-center gap-3 px-6 pt-[max(env(safe-area-inset-top),1.75rem)]">
          <Logo width={36} />
          <span className="font-display text-[1.75rem] leading-none">Grateful</span>
        </div>
        <div className="absolute inset-x-6 -bottom-3 flex items-end justify-around">
          {[60, 66, 72, 88, 78].map((size, level) => (
            <Mood key={level} level={level} full body="#ffffff" size={size} className="-mx-1" />
          ))}
        </div>
      </div>

      <div className="flex-1 px-6 pt-7 pb-10">
        {step === "code" ? (
          <form onSubmit={verifyCode}>
            <h1 className="text-3xl">Check your inbox</h1>
            <p className="mt-2 text-muted-foreground">
              We sent a code to <span className="font-semibold text-foreground">{email}</span>.
            </p>
            <label className="mt-5 block font-semibold" htmlFor="code">
              Sign-in code
            </label>
            <input
              id="code"
              required
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={`${field} text-center text-2xl font-semibold tracking-[0.35em]`}
            />
            {error && <Problem text={error} />}
            <button type="submit" disabled={busy} className={`${primary} mt-3`}>
              {busy ? "Signing in" : "Sign in"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setError(null);
              }}
              className="mt-3 h-12 w-full rounded-full font-semibold"
            >
              Use a different email
            </button>
          </form>
        ) : (
          <>
            <h1 className="text-3xl text-balance">A few kind words about your day, kept.</h1>
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={googleBusy}
              className="mt-6 flex h-14 w-full items-center justify-center gap-2.5 rounded-full border-2 border-foreground text-base font-semibold disabled:opacity-60"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
                />
              </svg>
              {googleBusy ? "Opening Google" : "Continue with Google"}
            </button>

            <form onSubmit={sendCode} className="mt-6">
              <label className="block font-semibold" htmlFor="email">
                Or with your email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={field}
              />
              {error && <Problem text={error} />}
              <button type="submit" disabled={busy} className={`${primary} mt-3`}>
                {busy ? "Sending" : "Email me a code"}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}

const field =
  "mt-2 h-14 w-full rounded-full border-2 border-input px-5 text-base outline-none focus:border-foreground";
const primary =
  "h-14 w-full rounded-full bg-primary text-base font-semibold text-primary-foreground transition-transform active:scale-[0.98] disabled:opacity-60";

function Problem({ text }: { text: string }) {
  return (
    <p role="alert" className="mt-2 font-medium text-destructive">
      {text}
    </p>
  );
}
