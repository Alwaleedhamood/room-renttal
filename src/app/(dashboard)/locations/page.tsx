import { prisma } from "@/lib/prisma";
import { LocationsClient } from "./LocationsClient";

export const dynamic = "force-dynamic";

export default async function LocationsPage() {
  const locations = await prisma.location.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { rooms: true } },
      rooms: { select: { status: true } },
    },
  });

  const data = locations.map((l) => ({
    id: l.id,
    name: l.name,
    roomCount: l._count.rooms,
    available: l.rooms.filter((r) => r.status === "AVAILABLE").length,
    booked: l.rooms.filter((r) => r.status === "BOOKED").length,
  }));

  return <LocationsClient initial={data} />;
}
