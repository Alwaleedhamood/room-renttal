import { prisma } from "@/lib/prisma";
import { handle, json, requireUser } from "@/lib/api";
import { sortPrismaRoomsByLocation } from "@/lib/utils";
import { roomSchema } from "@/lib/validation";

export async function GET(req: Request) {
  return handle(async () => {
    await requireUser();
    const { searchParams } = new URL(req.url);
    const locationId = searchParams.get("locationId") ?? undefined;
    const status = searchParams.get("status") ?? undefined;

    const rooms = sortPrismaRoomsByLocation(
      await prisma.room.findMany({
        where: {
          locationId,
          status: status as never,
        },
        include: { location: true },
      })
    );
    return json(rooms);
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireUser();
    const body = roomSchema.parse(await req.json());
    const room = await prisma.room.create({
      data: {
        roomNumber: body.roomNumber,
        locationId: body.locationId,
        dailyPrice: body.dailyPrice,
        weeklyPrice: body.weeklyPrice,
        monthlyPrice: body.monthlyPrice,
        description: body.description || null,
        status: body.status ?? "AVAILABLE",
      },
    });
    return json(room, 201);
  });
}
