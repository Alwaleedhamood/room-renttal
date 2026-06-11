import { prisma } from "@/lib/prisma";
import { handle, json, requireUser } from "@/lib/api";
import { expenseSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    const body = expenseSchema.parse(await req.json());
    const expense = await prisma.expense.update({
      where: { id },
      data: {
        title: body.title,
        category: body.category,
        amount: body.amount,
        expenseDate: body.expenseDate,
        locationId: body.locationId || null,
        roomId: body.roomId || null,
        notes: body.notes || null,
      },
    });
    return json(expense);
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    await prisma.expense.delete({ where: { id } });
    return json({ ok: true });
  });
}
