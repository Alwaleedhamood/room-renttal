import { type ClassValue, clsx } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatCurrency(amount: number): string {
  return `${amount.toFixed(3)} ر.ع.`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function toDateInputValue(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().split("T")[0];
}

function atMidnight(d: Date | string): Date {
  if (typeof d === "string") {
    return new Date(d.slice(0, 10) + "T00:00:00");
  }
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Number of billed days/nights (same calendar day = 1 day). */
export function bookingDays(startDate: Date | string, endDate: Date | string): number {
  const start = atMidnight(startDate);
  const end = atMidnight(endDate);
  if (end < start) return 0;
  const ms = end.getTime() - start.getTime();
  return Math.max(1, Math.ceil(ms / 86_400_000));
}

/** Whether a booking occupies a room on the given calendar date. */
export function bookingOccupiesOn(
  startDate: Date | string,
  endDate: Date | string,
  night: Date | string
): boolean {
  const start = atMidnight(startDate);
  const end = atMidnight(endDate);
  const n = atMidnight(night);
  if (start.getTime() === end.getTime()) {
    return n.getTime() === start.getTime();
  }
  return start <= n && n < end;
}

export function isValidBookingRange(startDate: Date | string, endDate: Date | string): boolean {
  return atMidnight(endDate) >= atMidnight(startDate);
}

/** Western digits for sorting (supports Arabic-Indic numerals). */
export function normalizeRoomNumber(roomNumber: string): string {
  const arabicIndic = "٠١٢٣٤٥٦٧٨٩";
  const easternArabic = "۰۱۲۳۴۵۶۷۸۹";
  return roomNumber
    .trim()
    .replace(/[٠-٩]/g, (d) => String(arabicIndic.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(easternArabic.indexOf(d)));
}

/** Numeric value for room ordering (1, 2, … 10 not 1, 10, 2). */
export function roomNumberSortValue(roomNumber: string): number | null {
  const normalized = normalizeRoomNumber(roomNumber);
  if (/^\d+$/.test(normalized)) return parseInt(normalized, 10);
  const digits = normalized.match(/\d+/);
  return digits ? parseInt(digits[0], 10) : null;
}

export function compareRoomNumbers(a: string, b: string): number {
  const na = roomNumberSortValue(a);
  const nb = roomNumberSortValue(b);
  if (na !== null && nb !== null) return na - nb;
  if (na !== null) return -1;
  if (nb !== null) return 1;
  return normalizeRoomNumber(a).localeCompare(normalizeRoomNumber(b), "ar");
}

export function sortRoomsByNumber<T extends { roomNumber: string }>(rooms: T[]): T[] {
  return [...rooms].sort((a, b) => compareRoomNumbers(a.roomNumber, b.roomNumber));
}

export function sortRoomsByLocationAndNumber<
  T extends { roomNumber: string; locationName: string },
>(rooms: T[]): T[] {
  return [...rooms].sort((a, b) => {
    const byLocation = a.locationName.localeCompare(b.locationName, "ar");
    if (byLocation !== 0) return byLocation;
    return compareRoomNumbers(a.roomNumber, b.roomNumber);
  });
}

export function sortPrismaRoomsByLocation<
  T extends { roomNumber: string; location: { name: string } },
>(rooms: T[]): T[] {
  return [...rooms].sort((a, b) => {
    const byLocation = a.location.name.localeCompare(b.location.name, "ar");
    if (byLocation !== 0) return byLocation;
    return compareRoomNumbers(a.roomNumber, b.roomNumber);
  });
}

/**
 * Compute the rental total for a stay.
 * Uses the appropriate unit price and number of units (rounded up).
 */
export function calculateTotal(
  bookingType: "DAILY" | "WEEKLY" | "MONTHLY",
  startDate: Date,
  endDate: Date,
  prices: { dailyPrice: number; weeklyPrice: number; monthlyPrice: number }
): number {
  const days = bookingDays(startDate, endDate);

  switch (bookingType) {
    case "DAILY":
      return +(days * prices.dailyPrice).toFixed(3);
    case "WEEKLY": {
      const weeks = Math.max(1, Math.ceil(days / 7));
      return +(weeks * prices.weeklyPrice).toFixed(3);
    }
    case "MONTHLY": {
      const months = Math.max(1, Math.ceil(days / 30));
      return +(months * prices.monthlyPrice).toFixed(3);
    }
    default:
      return 0;
  }
}

export function generateBookingNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(Math.random() * 1296)
    .toString(36)
    .toUpperCase()
    .padStart(2, "0");
  return `BK-${ts}${rand}`;
}

export const STATUS_LABELS: Record<string, string> = {
  AVAILABLE: "متاحة",
  BOOKED: "محجوزة",
  MAINTENANCE: "صيانة",
  ACTIVE: "نشط",
  COMPLETED: "مكتمل",
  CANCELLED: "ملغي",
  CHANGED: "تم التغيير",
  PAID: "مدفوع",
  UNPAID: "غير مدفوع",
  PARTIALLY_PAID: "مدفوع جزئياً",
  DAILY: "يومي",
  WEEKLY: "أسبوعي",
  MONTHLY: "شهري",
  CASH: "نقداً",
  CARD: "بطاقة",
  ADMIN: "مدير",
  EMPLOYEE: "موظف",
  // expense categories
  ELECTRICITY: "كهرباء",
  WATER: "ماء",
  INTERNET: "إنترنت",
  CLEANING: "تنظيف",
  FURNITURE: "أثاث",
  SALARIES: "رواتب",
  SUPPLIES: "مستلزمات",
  OTHER: "أخرى",
};

export function label(value: string): string {
  return (
    STATUS_LABELS[value] ??
    value
      .toLowerCase()
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
  );
}
