import { prisma } from "@/lib/prisma";
import { handle, json, requireUser, ApiError } from "@/lib/api";
import { bookingSchema } from "@/lib/validation";
import { calculateTotal, generateBookingNumber, isValidBookingRange } from "@/lib/utils";
import { paymentStatusFor } from "@/lib/bookings";
import { sendBookingConfirmation } from "@/lib/notifications";

export async function GET(req: Request) {
  return handle(async () => {
    await requireUser();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") ?? undefined;
    const locationId = searchParams.get("locationId") ?? undefined;

    const bookings = await prisma.booking.findMany({
      where: {
        bookingStatus: status as never,
        room: locationId ? { locationId } : undefined,
      },
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        room: { include: { location: true } },
        payments: true,
      },
      take: 300,
    });
    return json(bookings);
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireUser();
    const body = bookingSchema.parse(await req.json());

    if (!isValidBookingRange(body.startDate, body.endDate)) {
      throw new ApiError(400, "تاريخ المغادرة لا يمكن أن يكون قبل تاريخ الدخول");
    }

    const room = await prisma.room.findUnique({
      where: { id: body.roomId },
      include: { location: true },
    });
    if (!room) throw new ApiError(404, "الغرفة غير موجودة");
    if (room.status !== "AVAILABLE") {
      throw new ApiError(400, "الغرفة غير متاحة");
    }

    // Resolve the customer: use the selected one, or find/create by phone.
    let customerId = body.customerId;
    if (!customerId) {
      const phone = body.customerPhone?.trim();
      if (!phone) throw new ApiError(400, "رقم هاتف العميل مطلوب");
      let found = await prisma.customer.findFirst({ where: { phone } });
      if (!found) {
        found = await prisma.customer.create({
          data: { name: body.customerName?.trim() || phone, phone },
        });
      } else if (
        body.customerName?.trim() &&
        found.name !== body.customerName.trim()
      ) {
        found = await prisma.customer.update({
          where: { id: found.id },
          data: { name: body.customerName.trim() },
        });
      }
      customerId = found.id;
    }

    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) throw new ApiError(404, "العميل غير موجود");

    const total =
      body.totalAmount && body.totalAmount > 0
        ? body.totalAmount
        : calculateTotal(body.bookingType, body.startDate, body.endDate, room);

    const paidInput = Math.min(body.paidAmount ?? 0, total);
    let paid = paidInput;
    if (body.paymentStatus === "PAID") {
      paid = total;
    } else if (body.paymentStatus === "UNPAID") {
      paid = 0;
    }
    const paymentStatus = paymentStatusFor(total, paid);

    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          bookingNumber: generateBookingNumber(),
          customerId,
          roomId: body.roomId,
          bookingType: body.bookingType,
          startDate: body.startDate,
          endDate: body.endDate,
          totalAmount: total,
          paymentMethod: body.paymentMethod,
          paymentStatus,
          bookingStatus: "ACTIVE",
          notes: body.notes || null,
        },
      });

      await tx.room.update({
        where: { id: body.roomId },
        data: { status: "BOOKED" },
      });

      if (paid > 0) {
        await tx.payment.create({
          data: {
            bookingId: created.id,
            amount: paid,
            paymentMethod: body.paymentMethod,
            paymentStatus,
          },
        });
      }

      return created;
    });

    // Fire-and-forget notification (does not block the response on failure).
    const notification = await sendBookingConfirmation({
      customerName: customer.name,
      customerPhone: customer.phone,
      locationName: room.location.name,
      roomNumber: room.roomNumber,
      bookingType: body.bookingType,
      startDate: body.startDate,
      endDate: body.endDate,
    });

    return json({ booking, notification }, 201);
  });
}
