import { prisma } from "@/lib/prisma";
import { sortPrismaRoomsByLocation } from "@/lib/utils";
import { RoomsClient } from "./RoomsClient";

export const dynamic = "force-dynamic";

export default async function RoomsPage() {
  const [roomsRaw, locations] = await Promise.all([
    prisma.room.findMany({
      include: { location: { select: { name: true } } },
    }),
    prisma.location.findMany({ orderBy: { name: "asc" } }),
  ]);

  const rooms = sortPrismaRoomsByLocation(roomsRaw);

  return (
    <RoomsClient
      initial={rooms.map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        locationId: r.locationId,
        locationName: r.location.name,
        dailyPrice: r.dailyPrice,
        weeklyPrice: r.weeklyPrice,
        monthlyPrice: r.monthlyPrice,
        description: r.description,
        status: r.status,
      }))}
      locations={locations.map((l) => ({ id: l.id, name: l.name }))}
    />
  );
}
