import { prisma } from "@/lib/prisma";

export type PaymentStatus = "PAID" | "UNPAID" | "PARTIALLY_PAID";

export function paymentStatusFor(total: number, paid: number): PaymentStatus {
  if (paid <= 0) return "UNPAID";
  if (paid + 0.0001 >= total) return "PAID";
  return "PARTIALLY_PAID";
}

/** Sum of all payments recorded for a booking. */
export async function totalPaid(bookingId: string): Promise<number> {
  const agg = await prisma.payment.aggregate({
    where: { bookingId },
    _sum: { amount: true },
  });
  return agg._sum.amount ?? 0;
}

/** Recompute and persist the booking's payment status from its payments. */
export async function syncPaymentStatus(bookingId: string): Promise<void> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: { totalAmount: true },
  });
  if (!booking) return;
  const paid = await totalPaid(bookingId);
  await prisma.booking.update({
    where: { id: bookingId },
    data: { paymentStatus: paymentStatusFor(booking.totalAmount, paid) },
  });
}
