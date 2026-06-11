import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { handle, json, requireAdmin, ApiError } from "@/lib/api";
import { userSchema } from "@/lib/validation";

export async function GET() {
  return handle(async () => {
    await requireAdmin();
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    return json(users);
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const body = userSchema.parse(await req.json());
    if (!body.password) {
      throw new ApiError(400, "كلمة المرور مطلوبة");
    }
    const hashed = await bcrypt.hash(body.password, 10);
    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        password: hashed,
        role: body.role,
      },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    return json(user, 201);
  });
}
