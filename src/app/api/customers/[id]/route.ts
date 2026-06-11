import { prisma } from "@/lib/prisma";
import { handle, json, requireUser } from "@/lib/api";
import { customerSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        bookings: {
          orderBy: { createdAt: "desc" },
          include: { room: { include: { location: true } } },
        },
      },
    });
    return json(customer);
  });
}

export async function PATCH(req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    const body = customerSchema.parse(await req.json());
    const customer = await prisma.customer.update({
      where: { id },
      data: {
        name: body.name,
        phone: body.phone,
        nationalId: body.nationalId || null,
        notes: body.notes || null,
      },
    });
    return json(customer);
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    await prisma.customer.delete({ where: { id } });
    return json({ ok: true });
  });
}
