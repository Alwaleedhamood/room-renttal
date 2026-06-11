import { prisma } from "@/lib/prisma";
import { handle, json, requireUser } from "@/lib/api";

export async function GET(req: Request) {
  return handle(async () => {
    await requireUser();
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() ?? "";

    if (!q) {
      return json({ customers: [], rooms: [], bookings: [] });
    }

    const [customers, rooms, bookings] = await Promise.all([
      prisma.customer.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
            { nationalId: { contains: q } },
          ],
        },
        include: { _count: { select: { bookings: true } } },
        take: 25,
      }),
      prisma.room.findMany({
        where: { roomNumber: { contains: q, mode: "insensitive" } },
        include: { location: true },
        take: 25,
      }),
      prisma.booking.findMany({
        where: {
          OR: [
            { bookingNumber: { contains: q, mode: "insensitive" } },
            { customer: { name: { contains: q, mode: "insensitive" } } },
            { customer: { phone: { contains: q } } },
            { room: { roomNumber: { contains: q, mode: "insensitive" } } },
          ],
        },
        include: {
          customer: true,
          room: { include: { location: true } },
          payments: true,
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
    ]);

    return json({
      customers: customers.map((c) => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        nationalId: c.nationalId,
        bookingCount: c._count.bookings,
      })),
      rooms: rooms.map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        locationName: r.location.name,
        status: r.status,
      })),
      bookings: bookings.map((b) => ({
        id: b.id,
        bookingNumber: b.bookingNumber,
        customerName: b.customer.name,
        customerPhone: b.customer.phone,
        roomNumber: b.room.roomNumber,
        locationName: b.room.location.name,
        bookingType: b.bookingType,
        bookingStatus: b.bookingStatus,
        paymentStatus: b.paymentStatus,
        startDate: b.startDate.toISOString(),
        endDate: b.endDate.toISOString(),
        totalAmount: b.totalAmount,
        paidAmount: b.payments.reduce((s, p) => s + p.amount, 0),
      })),
    });
  });
}
