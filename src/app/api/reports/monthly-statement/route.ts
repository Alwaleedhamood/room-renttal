import { handle, json, requireUser } from "@/lib/api";
import { getMonthlyStatement } from "@/lib/reports";

export async function GET(req: Request) {
  return handle(async () => {
    await requireUser();
    const { searchParams } = new URL(req.url);
    const year = Number(searchParams.get("year"));
    const month = Number(searchParams.get("month"));
    const locationId = searchParams.get("locationId") || undefined;

    if (!year || !month || month < 1 || month > 12) {
      return json({ error: "حدد السنة والشهر" }, 400);
    }

    const data = await getMonthlyStatement(year, month, locationId);
    return json(data);
  });
}
