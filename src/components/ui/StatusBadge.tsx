import { cn, label } from "@/lib/utils";

const COLORS: Record<string, string> = {
  AVAILABLE: "bg-green-100 text-green-700",
  BOOKED: "bg-amber-100 text-amber-700",
  MAINTENANCE: "bg-slate-200 text-slate-700",
  ACTIVE: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
  CHANGED: "bg-purple-100 text-purple-700",
  PAID: "bg-green-100 text-green-700",
  UNPAID: "bg-red-100 text-red-700",
  PARTIALLY_PAID: "bg-amber-100 text-amber-700",
  DAILY: "bg-sky-100 text-sky-700",
  WEEKLY: "bg-indigo-100 text-indigo-700",
  MONTHLY: "bg-violet-100 text-violet-700",
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={cn("badge", COLORS[value] ?? "bg-slate-100 text-slate-600")}>
      {label(value)}
    </span>
  );
}
