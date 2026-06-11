import { SignOutButton } from "@/components/layout/SignOutButton";
import { label } from "@/lib/utils";

export function Header({
  user,
  onMenuClick,
}: {
  user: { name?: string | null; email?: string | null; role: string };
  onMenuClick?: () => void;
}) {
  const initials = (user.name ?? user.email ?? "U")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-6">
      <div className="flex items-center gap-2 md:hidden">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="فتح القائمة"
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
        <p className="font-bold text-slate-800">تأجير الغرف</p>
      </div>
      <div className="hidden md:block" />
      <div className="flex items-center gap-4">
        <div className="text-end">
          <p className="text-sm font-medium text-slate-800">{user.name}</p>
          <p className="text-xs text-slate-400">{label(user.role)}</p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
          {initials}
        </div>
        <SignOutButton />
      </div>
    </header>
  );
}
