import { prisma } from "@/lib/prisma";
import { sortPrismaRoomsByLocation } from "@/lib/utils";
import { BookingsClient } from "./BookingsClient";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const [bookings, customers, rooms] = await Promise.all([
    prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        room: { include: { location: true } },
        payments: true,
      },
      take: 300,
    }),
    prisma.customer.findMany({ orderBy: { name: "asc" } }),
    prisma.room.findMany({
      include: { location: true },
    }),
  ]);

  const sortedRooms = sortPrismaRoomsByLocation(rooms);

  return (
    <BookingsClient
      initial={bookings.map((b) => ({
        id: b.id,
        bookingNumber: b.bookingNumber,
        customerName: b.customer.name,
        customerPhone: b.customer.phone,
        roomId: b.roomId,
        roomNumber: b.room.roomNumber,
        locationName: b.room.location.name,
        bookingType: b.bookingType,
        startDate: b.startDate.toISOString(),
        endDate: b.endDate.toISOString(),
        totalAmount: b.totalAmount,
        paidAmount: b.payments.reduce((s, p) => s + p.amount, 0),
        paymentMethod: b.paymentMethod,
        paymentStatus: b.paymentStatus,
        bookingStatus: b.bookingStatus,
        notes: b.notes,
      }))}
      customers={customers.map((c) => ({ id: c.id, name: c.name, phone: c.phone }))}
      rooms={sortedRooms.map((r) => ({
        id: r.id,
        roomNumber: r.roomNumber,
        locationName: r.location.name,
        status: r.status,
        dailyPrice: r.dailyPrice,
        weeklyPrice: r.weeklyPrice,
        monthlyPrice: r.monthlyPrice,
      }))}
    />
  );
}
