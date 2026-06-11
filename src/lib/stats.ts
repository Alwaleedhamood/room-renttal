import { prisma } from "@/lib/prisma";

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}
function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function endOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

export type DashboardStats = Awaited<ReturnType<typeof getDashboardStats>>;

export async function getDashboardStats() {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const dayStart = startOfDay(now);
  const dayEnd = endOfDay(now);

  const [
    totalRooms,
    availableRooms,
    bookedRooms,
    maintenanceRooms,
    todaysBookings,
    monthRevenueAgg,
    monthExpensesAgg,
    mostRentedGroup,
  ] = await Promise.all([
    prisma.room.count(),
    prisma.room.count({ where: { status: "AVAILABLE" } }),
    prisma.room.count({ where: { status: "BOOKED" } }),
    prisma.room.count({ where: { status: "MAINTENANCE" } }),
    prisma.booking.count({
      where: { startDate: { gte: dayStart, lte: dayEnd } },
    }),
    prisma.payment.aggregate({
      where: { paymentDate: { gte: monthStart, lte: monthEnd } },
      _sum: { amount: true },
    }),
    prisma.expense.aggregate({
      where: { expenseDate: { gte: monthStart, lte: monthEnd } },
      _sum: { amount: true },
    }),
    prisma.booking.groupBy({
      by: ["roomId"],
      _count: { roomId: true },
      orderBy: { _count: { roomId: "desc" } },
      take: 1,
    }),
  ]);

  const monthlyRevenue = monthRevenueAgg._sum.amount ?? 0;
  const monthlyExpenses = monthExpensesAgg._sum.amount ?? 0;

  let mostRentedRoom: string | null = null;
  if (mostRentedGroup[0]) {
    const room = await prisma.room.findUnique({
      where: { id: mostRentedGroup[0].roomId },
      include: { location: true },
    });
    if (room) mostRentedRoom = `${room.location.name} · ${room.roomNumber}`;
  }

  const occupancyRate =
    totalRooms > 0 ? Math.round((bookedRooms / totalRooms) * 100) : 0;

  return {
    totalRooms,
    availableRooms,
    bookedRooms,
    maintenanceRooms,
    todaysBookings,
    monthlyRevenue,
    monthlyExpenses,
    netProfit: monthlyRevenue - monthlyExpenses,
    mostRentedRoom,
    occupancyRate,
  };
}

/** Revenue / expenses / profit for the last `months` months. */
export async function getMonthlySeries(months = 6) {
  const now = new Date();
  const result: {
    month: string;
    revenue: number;
    expenses: number;
    profit: number;
  }[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = startOfMonth(d);
    const end = endOfMonth(d);

    const [rev, exp] = await Promise.all([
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
      month: d.toLocaleString("en-US", { month: "short", year: "2-digit" }),
      revenue: +revenue.toFixed(3),
      expenses: +expenses.toFixed(3),
      profit: +(revenue - expenses).toFixed(3),
    });
  }
  return result;
}

/** Top rooms by booking count. */
export async function getMostRentedRooms(limit = 5) {
  const groups = await prisma.booking.groupBy({
    by: ["roomId"],
    _count: { roomId: true },
    orderBy: { _count: { roomId: "desc" } },
    take: limit,
  });

  const rooms = await prisma.room.findMany({
    where: { id: { in: groups.map((g) => g.roomId) } },
    include: { location: true },
  });

  return groups.map((g) => {
    const room = rooms.find((r) => r.id === g.roomId);
    return {
      name: room ? `${room.location.name} ${room.roomNumber}` : "Unknown",
      bookings: g._count.roomId,
    };
  });
}
