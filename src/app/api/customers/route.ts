import { prisma } from "@/lib/prisma";
import { handle, json, requireUser } from "@/lib/api";
import { customerSchema } from "@/lib/validation";

export async function GET(req: Request) {
  return handle(async () => {
    await requireUser();
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim();

    const customers = await prisma.customer.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
              { nationalId: { contains: q } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { bookings: true } } },
      take: 200,
    });
    return json(customers);
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireUser();
    const body = customerSchema.parse(await req.json());
    const customer = await prisma.customer.create({
      data: {
        name: body.name,
        phone: body.phone,
        nationalId: body.nationalId || null,
        notes: body.notes || null,
      },
    });
    return json(customer, 201);
  });
}
