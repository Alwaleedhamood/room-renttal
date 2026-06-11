import { prisma } from "@/lib/prisma";
import { handle, json, requireUser, ApiError } from "@/lib/api";
import { bookingUpdateSchema } from "@/lib/validation";
import { calculateTotal, isValidBookingRange } from "@/lib/utils";
import { syncPaymentStatus } from "@/lib/bookings";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        customer: true,
        room: { include: { location: true } },
        payments: { orderBy: { paymentDate: "desc" } },
      },
    });
    if (!booking) throw new ApiError(404, "الحجز غير موجود");
    return json(booking);
  });
}

export async function PATCH(req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    const body = bookingUpdateSchema.parse(await req.json());

    const existing = await prisma.booking.findUnique({
      where: { id },
      include: { room: true },
    });
    if (!existing) throw new ApiError(404, "الحجز غير موجود");

    const startDate = body.startDate ?? existing.startDate;
    const endDate = body.endDate ?? existing.endDate;
    const bookingType = body.bookingType ?? existing.bookingType;

    if (!isValidBookingRange(startDate, endDate)) {
      throw new ApiError(400, "تاريخ المغادرة لا يمكن أن يكون قبل تاريخ الدخول");
    }

    let total = existing.totalAmount;
    if (body.totalAmount && body.totalAmount > 0) {
      total = body.totalAmount;
    } else if (body.bookingType || body.startDate || body.endDate) {
      total = calculateTotal(bookingType, startDate, endDate, existing.room);
    }

    await prisma.booking.update({
      where: { id },
      data: {
        bookingType,
        startDate,
        endDate,
        totalAmount: total,
        paymentMethod: body.paymentMethod ?? existing.paymentMethod,
        notes: body.notes !== undefined ? body.notes || null : existing.notes,
      },
    });

    await syncPaymentStatus(id);

    const updated = await prisma.booking.findUnique({
      where: { id },
      include: { customer: true, room: { include: { location: true } }, payments: true },
    });
    return json(updated);
  });
}
