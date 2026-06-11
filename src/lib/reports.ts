import { prisma } from "@/lib/prisma";

const REVENUE_STATUSES = ["ACTIVE", "COMPLETED", "CHANGED"] as const;
const STATEMENT_STATUSES = ["ACTIVE", "COMPLETED"] as const;

const AR_DAYS = [
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

const AR_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

import {
  type MonthlyStatementCell,
  type MonthlyStatementEntry,
} from "@/lib/monthly-statement";

export type MonthlyStatementDay = {
  dateLabel: string;
  dayName: string;
  rooms: Record<string, MonthlyStatementCell>;
  dailyTotal: number;
  cardTotal: number;
  cashTotal: number;
};

export type MonthlyStatementRoom = {
  id: string;
  roomNumber: string;
  locationName: string;
  label: string;
  monthTotal: number;
};

export type MonthlyStatement = {
  year: number;
  month: number;
  monthLabel: string;
  locationName: string | null;
  rooms: MonthlyStatementRoom[];
  days: MonthlyStatementDay[];
  grandTotal: number;
  totalCard: number;
  totalCash: number;
};

import { bookingOccupiesOn, bookingDays, sortPrismaRoomsByLocation } from "@/lib/utils";

function perDayAmount(totalAmount: number, startDate: Date, endDate: Date): number {
  return +(totalAmount / bookingDays(startDate, endDate)).toFixed(3);
}

function bookingToStatementEntry(booking: {
  totalAmount: number;
  startDate: Date;
  endDate: Date;
  paymentStatus: string;
  paymentMethod: "CASH" | "CARD";
  payments: { amount: number; paymentMethod: "CASH" | "CARD" }[];
  customer: { phone: string | null };
}): MonthlyStatementEntry {
  const amount = perDayAmount(
    booking.totalAmount,
    booking.startDate,
    booking.endDate
  );
  const paidSum = booking.payments.reduce((s, p) => s + p.amount, 0);
  const paid =
    booking.paymentStatus === "PAID" ||
    (booking.paymentStatus === "PARTIALLY_PAID" && paidSum > 0);

  let paymentMethod: "CASH" | "CARD" = booking.paymentMethod;
  if (booking.payments.length > 0) {
    const cardPaid = booking.payments
      .filter((p) => p.paymentMethod === "CARD")
      .reduce((s, p) => s + p.amount, 0);
    const cashPaid = booking.payments
      .filter((p) => p.paymentMethod === "CASH")
      .reduce((s, p) => s + p.amount, 0);
    if (cardPaid > 0 || cashPaid > 0) {
      paymentMethod = cardPaid >= cashPaid ? "CARD" : "CASH";
    }
  }

  return {
    paid,
    paymentMethod,
    amount,
    phone: booking.customer.phone,
  };
}

/** Monthly grid statement: rooms as columns, days as rows, card/cash breakdown. */
export async function getMonthlyStatement(
  year: number,
  month: number,
  locationId?: string
): Promise<MonthlyStatement> {
  const monthIndex = month - 1;
  const daysInMonth = new Date(year, month, 0).getDate();

  const roomsRaw = sortPrismaRoomsByLocation(
    await prisma.room.findMany({
      where: locationId ? { locationId } : undefined,
      include: { location: true },
    })
  );

  const monthStart = new Date(year, monthIndex, 1);

  const bookings = await prisma.booking.findMany({
    where: {
      bookingStatus: { in: [...STATEMENT_STATUSES] },
      roomId: { in: roomsRaw.map((r) => r.id) },
      startDate: { lt: new Date(year, monthIndex, daysInMonth + 1) },
      endDate: { gt: monthStart },
    },
    include: {
      customer: { select: { phone: true } },
      payments: { select: { amount: true, paymentMethod: true } },
    },
  });

  const rooms: MonthlyStatementRoom[] = roomsRaw.map((r) => ({
    id: r.id,
    roomNumber: r.roomNumber,
    locationName: r.location.name,
    label: `الغرفة رقم (${r.roomNumber})`,
    monthTotal: 0,
  }));

  const roomTotals: Record<string, number> = {};
  for (const r of rooms) roomTotals[r.id] = 0;

  const days: MonthlyStatementDay[] = [];
  let grandTotal = 0;
  let totalCard = 0;
  let totalCash = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const night = new Date(year, monthIndex, day);
    const nextDay = day === daysInMonth ? 1 : day + 1;
    const dateLabel =
      day === daysInMonth ? `(${day})-(1)` : `(${day})-(${nextDay})`;

    const cells: Record<string, MonthlyStatementCell> = {};
    let dailyTotal = 0;
    let cardTotal = 0;
    let cashTotal = 0;

    for (const room of rooms) {
      const dayBookings = bookings
        .filter(
          (b) =>
            b.roomId === room.id &&
            b.bookingStatus !== "CANCELLED" &&
            bookingOccupiesOn(b.startDate, b.endDate, night)
        )
        .sort(
          (a, b) =>
            a.startDate.getTime() - b.startDate.getTime() ||
            a.createdAt.getTime() - b.createdAt.getTime()
        );

      if (dayBookings.length === 0) {
        cells[room.id] = { booked: false, entries: [] };
        continue;
      }

      const entries = dayBookings.map(bookingToStatementEntry);

      cells[room.id] = {
        booked: true,
        entries,
      };

      for (const entry of entries) {
        dailyTotal += entry.amount;
        roomTotals[room.id] += entry.amount;
        grandTotal += entry.amount;

        if (entry.paymentMethod === "CASH") {
          cashTotal += entry.amount;
          totalCash += entry.amount;
        } else {
          cardTotal += entry.amount;
          totalCard += entry.amount;
        }
      }
    }

    days.push({
      dateLabel,
      dayName: AR_DAYS[night.getDay()],
      rooms: cells,
      dailyTotal: +dailyTotal.toFixed(3),
      cardTotal: +cardTotal.toFixed(3),
      cashTotal: +cashTotal.toFixed(3),
    });
  }

  for (const room of rooms) {
    room.monthTotal = +(roomTotals[room.id] ?? 0).toFixed(3);
  }

  const locationName =
    locationId && roomsRaw[0] ? roomsRaw[0].location.name : null;

  return {
    year,
    month,
    monthLabel: `${AR_MONTHS[monthIndex]} ${year}`,
    locationName,
    rooms,
    days,
    grandTotal: +grandTotal.toFixed(3),
    totalCard: +totalCard.toFixed(3),
    totalCash: +totalCash.toFixed(3),
  };
}

export async function getRoomPerformance() {
  const rooms = await prisma.room.findMany({
    include: {
      location: true,
      bookings: {
        include: { payments: true },
      },
    },
  });

  const totalRoomCount = rooms.length;

  const rows = rooms.map((room) => {
    const relevant = room.bookings.filter((b) =>
      REVENUE_STATUSES.includes(b.bookingStatus as never)
    );
    const revenue = relevant.reduce(
      (s, b) => s + b.payments.reduce((ps, p) => ps + p.amount, 0),
      0
    );
    const lastBooking = room.bookings.reduce<Date | null>((latest, b) => {
      if (!latest || b.startDate > latest) return b.startDate;
      return latest;
    }, null);

    return {
      id: room.id,
      roomNumber: room.roomNumber,
      locationName: room.location.name,
      totalBookings: room.bookings.length,
      revenue: +revenue.toFixed(3),
      lastBookingDate: lastBooking ? lastBooking.toISOString() : null,
    };
  });

  rows.sort((a, b) => b.totalBookings - a.totalBookings);

  const withBookings = rows.filter((r) => r.totalBookings > 0);

  return {
    rows,
    totalRoomCount,
    mostRented: withBookings[0] ?? null,
    leastRented:
      withBookings.length > 0 ? withBookings[withBookings.length - 1] : null,
  };
}

export async function getMonthlyComparison(months = 6) {
  const now = new Date();
  const result: {
    month: string;
    bookings: number;
    revenue: number;
    expenses: number;
    profit: number;
  }[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);

    const [bookingCount, rev, exp] = await Promise.all([
      prisma.booking.count({
        where: { createdAt: { gte: start, lte: end } },
      }),
      prisma.payment.aggregate({
        where: { paymentDate: { gte: start, lte: end } },
        _sum: { amount: true },
      }),
      prisma.expense.aggregate({
        where: { expenseDate: { gte: start, lte: end } },
        _sum: { amount: true },
      }),
    ]);

    const revenue = rev._sum.amount ?? 0;
    const expenses = exp._sum.amount ?? 0;

    result.push({
      month: d.toLocaleString("en-US", { month: "long", year: "numeric" }),
      bookings: bookingCount,
      revenue: +revenue.toFixed(3),
      expenses: +expenses.toFixed(3),
      profit: +(revenue - expenses).toFixed(3),
    });
  }
  return result;
}

export async function getFinancialReport() {
  const [rev, exp] = await Promise.all([
    prisma.payment.aggregate({ _sum: { amount: true } }),
    prisma.expense.aggregate({ _sum: { amount: true } }),
  ]);
  const revenue = rev._sum.amount ?? 0;
  const expenses = exp._sum.amount ?? 0;
  return {
    totalRevenue: +revenue.toFixed(3),
    totalExpenses: +expenses.toFixed(3),
    netProfit: +(revenue - expenses).toFixed(3),
  };
}

export async function getLocationPerformance() {
  const locations = await prisma.location.findMany({
    include: {
      rooms: {
        include: {
          bookings: { include: { payments: true } },
        },
      },
      expenses: true,
    },
  });

  return locations.map((loc) => {
    let bookings = 0;
    let revenue = 0;
    for (const room of loc.rooms) {
      bookings += room.bookings.length;
      for (const b of room.bookings) {
        revenue += b.payments.reduce((s, p) => s + p.amount, 0);
      }
    }
    const expenses = loc.expenses.reduce((s, e) => s + e.amount, 0);
    return {
      id: loc.id,
      name: loc.name,
      roomCount: loc.rooms.length,
      bookings,
      revenue: +revenue.toFixed(3),
      expenses: +expenses.toFixed(3),
      profit: +(revenue - expenses).toFixed(3),
    };
  });
}
