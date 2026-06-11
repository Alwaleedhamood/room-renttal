import { prisma } from "@/lib/prisma";
import { handle, json, requireUser, ApiError } from "@/lib/api";
import { paymentSchema } from "@/lib/validation";
import { paymentStatusFor, totalPaid } from "@/lib/bookings";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    const body = paymentSchema.parse(await req.json());

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new ApiError(404, "الحجز غير موجود");

    const alreadyPaid = await totalPaid(id);
    const newTotalPaid = alreadyPaid + body.amount;
    const status = paymentStatusFor(booking.totalAmount, newTotalPaid);

    await prisma.$transaction([
      prisma.payment.create({
        data: {
          bookingId: id,
          amount: body.amount,
          paymentMethod: body.paymentMethod,
          paymentStatus: status,
        },
      }),
      prisma.booking.update({
        where: { id },
        data: { paymentStatus: status, paymentMethod: body.paymentMethod },
      }),
    ]);

    return json({ ok: true, paymentStatus: status, totalPaid: newTotalPaid }, 201);
  });
}
