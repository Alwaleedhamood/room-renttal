import { prisma } from "@/lib/prisma";
import { handle, json, requireUser } from "@/lib/api";
import { expenseSchema } from "@/lib/validation";

export async function GET(req: Request) {
  return handle(async () => {
    await requireUser();
    const { searchParams } = new URL(req.url);
    const locationId = searchParams.get("locationId") ?? undefined;
    const category = searchParams.get("category") ?? undefined;

    const expenses = await prisma.expense.findMany({
      where: { locationId, category: category as never },
      orderBy: { expenseDate: "desc" },
      include: { location: true, room: true },
      take: 500,
    });
    return json(expenses);
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireUser();
    const body = expenseSchema.parse(await req.json());
    const expense = await prisma.expense.create({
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
    return json(expense, 201);
  });
}
