import { prisma } from "@/lib/prisma";
import { sortPrismaRoomsByLocation } from "@/lib/utils";
import { ExpensesClient } from "./ExpensesClient";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  const [expenses, locations, rooms] = await Promise.all([
    prisma.expense.findMany({
      orderBy: { expenseDate: "desc" },
      include: { location: true, room: true },
    }),
    prisma.location.findMany({ orderBy: { name: "asc" } }),
    prisma.room.findMany({
      include: { location: true },
    }),
  ]);

  const sortedRooms = sortPrismaRoomsByLocation(rooms);

  return (
    <ExpensesClient
      initial={expenses.map((e) => ({
        id: e.id,
        title: e.title,
        category: e.category,
        amount: e.amount,
        expenseDate: e.expenseDate.toISOString(),
        locationId: e.locationId,
        locationName: e.location?.name ?? null,
        roomId: e.roomId,
        roomNumber: e.room?.roomNumber ?? null,
        notes: e.notes,
      }))}
      locations={locations.map((l) => ({ id: l.id, name: l.name }))}
      rooms={sortedRooms.map((r) => ({
        id: r.id,
        label: `${r.location.name} · ${r.roomNumber}`,
      }))}
    />
  );
}
