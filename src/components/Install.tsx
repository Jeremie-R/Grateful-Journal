import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Share, X } from "lucide-react";
import { Mood } from "@/components/Mood";
import { MoodMix } from "@/components/MoodMix";
import { INK, PLUS, PLUS_PATH, WIDGET_SHAPES } from "@/lib/art";
import { ANDROID_APP_URL, useInstallKind } from "@/lib/install";
import { dismissHomescreenPrompt, getProfile } from "@/lib/profile.functions";

const button =
  "inline-grid h-12 place-items-center rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground";

/** How to get Grateful onto this device's home screen. Nothing on a computer, or once it's there. */
export function InstallSteps() {
  const kind = useInstallKind();
  const [started, setStarted] = useState(false);
  if (kind === "android")
    return (
      <>
        <p className="leading-6">
          The Android app adds widgets: your mood colours, and today’s entry one tap away.
        </p>
        {started && (
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 leading-6">
            <li>Open the downloaded file, grateful.apk.</li>
            <li>If Android asks, allow your browser to install apps.</li>
            <li>Hold an empty spot on your home screen, tap Widgets, then Grateful.</li>
          </ol>
        )}
        <a href={ANDROID_APP_URL} onClick={() => setStarted(true)} className={`${button} mt-4`}>
          {started ? "Download again" : "Get the Android app"}
        </a>
      </>
    );
  if (kind === "ios")
    return (
      <p className="leading-6">
        In Safari, tap <Share className="inline h-5 w-5 -translate-y-0.5" aria-label="Share" />,
        then “Add to Home Screen”.
      </p>
    );
  return null;
}

/** Suggests installing, once: closing it is remembered on the account. */
export function InstallBanner() {
  const kind = useInstallKind();
  const queryClient = useQueryClient();
  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: () => getProfile(),
    enabled: kind != null,
  });
  const dismiss = useMutation({
    mutationFn: () => dismissHomescreenPrompt(),
    onMutate: () => {
      if (profile)
        queryClient.setQueryData(["profile"], { ...profile, homescreen_prompt_dismissed: true });
    },
  });
  if (!kind || !profile || profile.homescreen_prompt_dismissed) return null;
  return (
    <section className="relative mt-5 rounded-[2rem] bg-mood-soso-soft p-5">
      <button
        onClick={() => dismiss.mutate()}
        aria-label="Hide this"
        className="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-card"
      >
        <X className="h-5 w-5" aria-hidden />
      </button>
      {kind === "android" && (
        <div className="mb-3 flex gap-3">
          <WidgetPreview shape="arch" counts={[0, 1, 2, 5, 3]} level={3} />
          <WidgetPreview shape="triangle" counts={[1, 3, 2, 2, 5]} />
        </div>
      )}
      <h2 className="mb-1 pr-12 text-xl">Keep it on your home screen</h2>
      <InstallSteps />
    </section>
  );
}

function WidgetPreview({
  shape,
  counts,
  level,
}: {
  shape: keyof typeof WIDGET_SHAPES;
  counts: number[];
  /** Who stands in it; without one it gets the "new entry" bubble. */
  level?: number;
}) {
  return (
    <div className="h-20 w-20" aria-hidden>
      <div
        className="relative h-[200px] w-[200px] origin-top-left scale-[0.4]"
        style={{ clipPath: `path("${WIDGET_SHAPES[shape]}")` }}
      >
        <MoodMix counts={counts} aspect={1} />
        {level != null ? (
          <Mood
            level={level}
            full
            body="#ffffff"
            size={128}
            className="absolute -bottom-1 left-[38px]"
          />
        ) : (
          <svg viewBox="0 0 200 200" className="absolute inset-0">
            <circle cx={PLUS.x} cy={PLUS.y} r={PLUS.r} fill="#ffffff" />
            <path d={PLUS_PATH} stroke={INK} strokeWidth={PLUS.width} strokeLinecap="round" />
          </svg>
        )}
      </div>
    </div>
  );
}
