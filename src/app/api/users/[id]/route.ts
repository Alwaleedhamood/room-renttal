import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { handle, json, requireAdmin, ApiError } from "@/lib/api";
import { userSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  return handle(async () => {
    await requireAdmin();
    const { id } = await params;
    const body = userSchema.parse(await req.json());

    const data: Record<string, unknown> = {
      name: body.name,
      email: body.email,
      role: body.role,
    };
    if (body.password) {
      data.password = await bcrypt.hash(body.password, 10);
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    return json(user);
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    if (admin.id === id) {
      throw new ApiError(400, "لا يمكنك حذف حسابك الخاص");
    }
    await prisma.user.delete({ where: { id } });
    return json({ ok: true });
  });
}
