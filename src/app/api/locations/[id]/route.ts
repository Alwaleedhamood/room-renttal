import { prisma } from "@/lib/prisma";
import { handle, json, requireUser } from "@/lib/api";
import { locationSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    const data = locationSchema.parse(await req.json());
    const location = await prisma.location.update({ where: { id }, data });
    return json(location);
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handle(async () => {
    await requireUser();
    const { id } = await params;
    await prisma.location.delete({ where: { id } });
    return json({ ok: true });
  });
}
