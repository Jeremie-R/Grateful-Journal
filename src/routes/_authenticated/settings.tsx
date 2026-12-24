import { useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight, Download, LogOut } from "lucide-react";
import { toast } from "sonner";
import { InstallSteps } from "@/components/Install";
import { LetterSettings } from "@/components/Letter";
import { Mood } from "@/components/Mood";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { syncWidgets } from "@/lib/android";
import { authClient } from "@/lib/auth-client";
import { setClaudeKey } from "@/lib/claude";
import { dayKey } from "@/lib/dates";
import { deleteAllEntries } from "@/lib/entries.functions";
import { useInstallKind } from "@/lib/install";
import { deleteAccount, getProfile, updateNickname } from "@/lib/profile.functions";
import { clearDrafts, flush, hasUnsent, stopSync, useEntries } from "@/lib/sync";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { entries } = useEntries();
  const installKind = useInstallKind();

  async function leaveAccount() {
    stopSync();
    // The home screen shouldn't keep showing the moods of someone who left.
    syncWidgets([]);
    setClaudeKey(null);
    await authClient.signOut();
    await navigate({ to: "/auth", replace: true });
    queryClient.clear();
  }

  async function signOut() {
    await flush();
    if (hasUnsent()) {
      toast("Some writing isn’t saved online yet. Reconnect, then sign out.");
      return;
    }
    await leaveAccount();
  }

  const wipe = useMutation({
    mutationFn: () => deleteAllEntries(),
    onSuccess: () => {
      clearDrafts();
      queryClient.setQueryData(["entries"], []);
      toast("Your journal is empty now");
    },
    onError: () => toast("Nothing was deleted. Check your connection and try again."),
  });

  const removeAccount = useMutation({
    mutationFn: () => deleteAccount(),
    onSuccess: () => {
      clearDrafts();
      return leaveAccount();
    },
    onError: () => toast("Your account wasn’t deleted. Check your connection and try again."),
  });

  function exportEntries() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `grateful-entries-${dayKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const count = `${entries.length} ${entries.length === 1 ? "entry" : "entries"}`;

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pt-[max(env(safe-area-inset-top),1.5rem)] pb-16">
      <header className="flex items-center gap-3">
        <Link
          to="/"
          aria-label="Back"
          className="grid h-12 w-12 place-items-center rounded-full bg-secondary"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <h1 className="text-[2.125rem] leading-10">Settings</h1>
      </header>

      <div className="relative mt-6 overflow-hidden rounded-[2rem] bg-mood-good-soft p-5 pr-28">
        <Nickname />
        <p className="mt-3 text-[0.9375rem] break-words">{user.email}</p>
        <Mood level={3} full size={100} className="absolute right-3 -bottom-5" />
      </div>

      {installKind && (
        <section className="mt-7 px-1">
          <h2 className="mb-1 text-xl">On your home screen</h2>
          <InstallSteps />
        </section>
      )}

      <section className="mt-7">
        <h2 className="mb-1 px-1 text-xl">Your journal</h2>
        <Row icon={<Download className="h-5 w-5" aria-hidden />} onClick={exportEntries}>
          Download {count}
          <span className="block text-sm font-normal text-muted-foreground">
            A JSON file with your moods and words. Photos aren’t in it.
          </span>
        </Row>
        <Row icon={<LogOut className="h-5 w-5" aria-hidden />} onClick={() => void signOut()}>
          Sign out
        </Row>
      </section>

      <LetterSettings />

      <section className="mt-7">
        <h2 className="mb-1 px-1 text-xl">Start over</h2>
        <Confirm
          trigger="Delete all entries"
          title={`Delete ${count}?`}
          body="Your moods, words and photos will be gone for good. Download them first if you may want them back."
          action="Delete all entries"
          onConfirm={() => wipe.mutate()}
        />
        <Confirm
          trigger="Delete my account"
          title="Delete your account?"
          body={`This removes your sign-in and ${count}, for good.`}
          action="Delete my account"
          onConfirm={() => removeAccount.mutate()}
        />
      </section>
    </main>
  );
}

function Nickname() {
  const queryClient = useQueryClient();
  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: () => getProfile() });
  const [draft, setDraft] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (nickname: string) => updateNickname({ data: { nickname: nickname || null } }),
    onSuccess: (row) => queryClient.setQueryData(["profile"], row),
    onError: () => toast("Your name wasn’t saved. Try again."),
  });
  return (
    <label className="block text-[0.9375rem] font-semibold">
      Your name
      <input
        value={draft ?? profile?.nickname ?? ""}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          const name = draft?.trim();
          if (name != null && name !== (profile?.nickname ?? "")) save.mutate(name);
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        maxLength={60}
        autoComplete="given-name"
        className="mt-1.5 h-12 w-full rounded-full bg-card px-4 text-base font-medium"
      />
    </label>
  );
}

const rowClass =
  "flex min-h-14 w-full items-center gap-3 border-b px-1 py-3 text-left text-base font-semibold";

function Row({
  icon,
  onClick,
  children,
}: {
  icon: ReactNode;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button onClick={onClick} className={rowClass}>
      {icon}
      <span className="flex-1">{children}</span>
      <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden />
    </button>
  );
}

function Confirm({
  trigger,
  title,
  body,
  action,
  onConfirm,
}: {
  trigger: string;
  title: string;
  body: string;
  action: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger className={`${rowClass} text-destructive`}>{trigger}</AlertDialogTrigger>
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-[2rem]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-2xl font-normal">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-base leading-6">{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-12 rounded-full text-base font-semibold">
            Keep it
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="h-12 rounded-full bg-destructive text-base font-semibold text-destructive-foreground hover:bg-destructive/90"
          >
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
