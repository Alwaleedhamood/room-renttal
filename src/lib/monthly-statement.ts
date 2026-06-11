export type MonthlyStatementEntry = {
  paid: boolean;
  paymentMethod: "CASH" | "CARD" | null;
  amount: number;
  phone: string | null;
};

export type MonthlyStatementCell = {
  booked: boolean;
  entries: MonthlyStatementEntry[];
};

export function entryPaymentDisplay(
  entry: MonthlyStatementEntry
): string | number {
  if (entry.paymentMethod === "CASH") return entry.amount;
  if (entry.paymentMethod === "CARD") return "@";
  return "";
}

export function formatStatementColumn(
  entries: MonthlyStatementEntry[],
  column: "booked" | "payment" | "amount" | "phone"
): string {
  if (entries.length === 0) return "";
  switch (column) {
    case "booked":
      return entries.map(() => "@").join("\n");
    case "payment":
      return entries
        .map(entryPaymentDisplay)
        .filter((v) => v !== "")
        .join("\n");
    case "amount":
      return entries
        .map((e) => (e.amount ? String(e.amount) : ""))
        .filter(Boolean)
        .join("\n");
    case "phone":
      return entries
        .map((e) => e.phone ?? "")
        .filter(Boolean)
        .join("\n");
  }
}
