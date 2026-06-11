import { prisma } from "@/lib/prisma";
import { handle, json, requireUser, ApiError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new ApiError(404, "الحجز غير موجود");
    if (booking.bookingStatus !== "ACTIVE") {
      throw new ApiError(400, "يمكن تسجيل المغادرة للحجوزات النشطة فقط");
    }

    await prisma.$transaction([
      prisma.booking.update({
        where: { id },
        data: { bookingStatus: "COMPLETED" },
      }),
      prisma.room.update({
        where: { id: booking.roomId },
        data: { status: "AVAILABLE" },
      }),
    ]);

    return json({ ok: true });
  });
}
