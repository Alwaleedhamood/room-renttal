import { prisma } from "@/lib/prisma";
import { handle, json, requireUser } from "@/lib/api";
import { locationSchema } from "@/lib/validation";

export async function GET() {
  return handle(async () => {
    await requireUser();
    const locations = await prisma.location.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { rooms: true } } },
    });
    return json(locations);
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireUser();
    const data = locationSchema.parse(await req.json());
    const location = await prisma.location.create({ data });
    return json(location, 201);
  });
}
