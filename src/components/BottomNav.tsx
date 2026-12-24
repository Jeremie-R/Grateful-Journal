import { Link } from "@tanstack/react-router";
import { BookOpen, CalendarDays, Sun } from "lucide-react";

const TABS = [
  { to: "/", label: "Today", icon: Sun },
  { to: "/journal", label: "Journal", icon: BookOpen },
  { to: "/patterns", label: "Patterns", icon: CalendarDays },
] as const;

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid h-[4.75rem] max-w-md grid-cols-3">
        {TABS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true }}
            className="group flex flex-col items-center justify-center gap-1 text-[0.8125rem] font-semibold text-muted-foreground data-[status=active]:text-foreground"
          >
            <span className="rounded-full px-5 py-1 transition-colors group-data-[status=active]:bg-mood-good-soft">
              <Icon className="h-[1.375rem] w-[1.375rem]" aria-hidden />
            </span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
