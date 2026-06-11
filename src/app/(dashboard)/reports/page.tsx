import { getSessionUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import {
  getFinancialReport,
  getLocationPerformance,
  getMonthlyComparison,
  getRoomPerformance,
} from "@/lib/reports";
import { ReportsClient } from "./ReportsClient";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const [user, financial, monthly, locationPerf, roomPerf, locations] =
    await Promise.all([
      getSessionUser(),
      getFinancialReport(),
      getMonthlyComparison(6),
      getLocationPerformance(),
      getRoomPerformance(),
      prisma.location.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);

  return (
    <ReportsClient
      isAdmin={user?.role === "ADMIN"}
      financial={financial}
      monthly={monthly}
      locationPerf={locationPerf}
      roomPerf={roomPerf}
      locations={locations}
    />
  );
}
