import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import {
  getDashboardStats,
  getMonthlySeries,
  getMostRentedRooms,
} from "@/lib/stats";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [stats, monthly, mostRented] = await Promise.all([
    getDashboardStats(),
    getMonthlySeries(6),
    getMostRentedRooms(5),
  ]);

  return (
    <div>
      <PageHeader
        title="لوحة التحكم"
        subtitle="نظرة عامة على نشاط التأجير"
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="إجمالي الغرف" value={stats.totalRooms} accent="slate" />
        <StatCard
          label="الغرف المتاحة"
          value={stats.availableRooms}
          accent="green"
        />
        <StatCard
          label="الغرف المحجوزة"
          value={stats.bookedRooms}
          accent="amber"
        />
        <StatCard
          label="تحت الصيانة"
          value={stats.maintenanceRooms}
          accent="slate"
        />
        <StatCard
          label="حجوزات اليوم"
          value={stats.todaysBookings}
          accent="brand"
        />
        <StatCard
          label="إيرادات الشهر"
          value={formatCurrency(stats.monthlyRevenue)}
          accent="green"
        />
        <StatCard
          label="مصروفات الشهر"
          value={formatCurrency(stats.monthlyExpenses)}
          accent="red"
        />
        <StatCard
          label="صافي الربح"
          value={formatCurrency(stats.netProfit)}
          accent={stats.netProfit >= 0 ? "green" : "red"}
        />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCard
          label="الأكثر تأجيراً"
          value={stats.mostRentedRoom ?? "—"}
          accent="brand"
        />
        <StatCard
          label="نسبة الإشغال"
          value={`${stats.occupancyRate}%`}
          hint={`${stats.bookedRooms} من ${stats.totalRooms} غرفة محجوزة`}
          accent="amber"
        />
      </div>

      <DashboardCharts
        monthly={monthly}
        mostRented={mostRented}
        occupancy={{
          available: stats.availableRooms,
          booked: stats.bookedRooms,
          maintenance: stats.maintenanceRooms,
        }}
      />
    </div>
  );
}
