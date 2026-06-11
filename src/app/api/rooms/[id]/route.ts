import { prisma } from "@/lib/prisma";
import { handle, json, requireUser, ApiError } from "@/lib/api";
import { roomSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    const body = roomSchema.partial().parse(await req.json());

    const data: Record<string, unknown> = {};
    if (body.roomNumber !== undefined) data.roomNumber = body.roomNumber;
    if (body.locationId !== undefined) data.locationId = body.locationId;
    if (body.dailyPrice !== undefined) data.dailyPrice = body.dailyPrice;
    if (body.weeklyPrice !== undefined) data.weeklyPrice = body.weeklyPrice;
    if (body.monthlyPrice !== undefined) data.monthlyPrice = body.monthlyPrice;
    if (body.description !== undefined) data.description = body.description || null;
    if (body.status !== undefined) data.status = body.status;

    const room = await prisma.room.update({ where: { id }, data });
    return json(room);
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    const activeBookings = await prisma.booking.count({
      where: { roomId: id, bookingStatus: "ACTIVE" },
    });
    if (activeBookings > 0) {
      throw new ApiError(400, "لا يمكن حذف غرفة لديها حجوزات نشطة");
    }
    await prisma.room.delete({ where: { id } });
    return json({ ok: true });
  });
}
