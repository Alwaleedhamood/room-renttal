import { prisma } from "@/lib/prisma";
import { CustomersClient } from "./CustomersClient";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { bookings: true } } },
  });

  return (
    <CustomersClient
      initial={customers.map((c) => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        nationalId: c.nationalId,
        notes: c.notes,
        bookingCount: c._count.bookings,
      }))}
    />
  );
}
