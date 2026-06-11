import { prisma } from "@/lib/prisma";
import { handle, json, requireUser, ApiError } from "@/lib/api";
import { changeRoomSchema } from "@/lib/validation";
import { calculateTotal, generateBookingNumber } from "@/lib/utils";

type Params = { params: Promise<{ id: string }> };

/**
 * Moves a customer to a different room. The original booking is marked
 * CHANGED (and its room freed), and a new ACTIVE booking is created on the
 * new room for the remaining dates, preserving history.
 */
export async function POST(req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    const { newRoomId } = changeRoomSchema.parse(await req.json());

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new ApiError(404, "الحجز غير موجود");
    if (booking.bookingStatus !== "ACTIVE") {
      throw new ApiError(400, "يمكن تغيير الغرفة للحجوزات النشطة فقط");
    }
    if (newRoomId === booking.roomId) {
      throw new ApiError(400, "اختر غرفة مختلفة");
    }

    const newRoom = await prisma.room.findUnique({ where: { id: newRoomId } });
    if (!newRoom) throw new ApiError(404, "الغرفة الجديدة غير موجودة");
    if (newRoom.status !== "AVAILABLE") {
      throw new ApiError(400, "الغرفة المختارة غير متاحة");
    }

    const newTotal = calculateTotal(
      booking.bookingType,
      booking.startDate,
      booking.endDate,
      newRoom
    );

    const result = await prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id },
        data: { bookingStatus: "CHANGED" },
      });
      await tx.room.update({
        where: { id: booking.roomId },
        data: { status: "AVAILABLE" },
      });

      const newBooking = await tx.booking.create({
        data: {
          bookingNumber: generateBookingNumber(),
          customerId: booking.customerId,
          roomId: newRoomId,
          bookingType: booking.bookingType,
          startDate: booking.startDate,
          endDate: booking.endDate,
          totalAmount: newTotal,
          paymentMethod: booking.paymentMethod,
          paymentStatus: "UNPAID",
          bookingStatus: "ACTIVE",
          notes: `Changed from booking ${booking.bookingNumber}`,
        },
      });

      await tx.room.update({
        where: { id: newRoomId },
        data: { status: "BOOKED" },
      });

      return newBooking;
    });

    return json({ ok: true, booking: result }, 201);
  });
}
