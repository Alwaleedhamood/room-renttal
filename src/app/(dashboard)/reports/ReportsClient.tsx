"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { formatCurrency, formatDate } from "@/lib/utils";
import { exportToExcel, exportToPdf, type ExportTable } from "@/lib/export";
import { MonthlyStatementSection } from "./MonthlyStatementSection";

type Financial = {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
};
type MonthRow = {
  month: string;
  bookings: number;
  revenue: number;
  expenses: number;
  profit: number;
};
type LocationPerf = {
  id: string;
  name: string;
  roomCount: number;
  bookings: number;
  revenue: number;
  expenses: number;
  profit: number;
};
type RoomRow = {
  id: string;
  roomNumber: string;
  locationName: string;
  totalBookings: number;
  revenue: number;
  lastBookingDate: string | null;
};
type RoomPerf = {
  rows: RoomRow[];
  totalRoomCount: number;
  mostRented: RoomRow | null;
  leastRented: RoomRow | null;
};

export function ReportsClient({
  isAdmin,
  financial,
  monthly,
  locationPerf,
  roomPerf,
  locations,
}: {
  isAdmin: boolean;
  financial: Financial;
  monthly: MonthRow[];
  locationPerf: LocationPerf[];
  roomPerf: RoomPerf;
  locations: { id: string; name: string }[];
}) {
  function buildTables(): ExportTable[] {
    return [
      {
        title: "الملخص المالي",
        headers: ["المؤشر", "المبلغ (ر.ع.)"],
        rows: [
          ["إجمالي الإيرادات", financial.totalRevenue.toFixed(3)],
          ["إجمالي المصروفات", financial.totalExpenses.toFixed(3)],
          ["صافي الربح", financial.netProfit.toFixed(3)],
        ],
      },
      {
        title: "المقارنة الشهرية",
        headers: ["الشهر", "الحجوزات", "الإيرادات", "المصروفات", "الأرباح"],
        rows: monthly.map((m) => [
          m.month,
          m.bookings,
          m.revenue.toFixed(3),
          m.expenses.toFixed(3),
          m.profit.toFixed(3),
        ]),
      },
      {
        title: "أداء المواقع",
        headers: ["الموقع", "الغرف", "الحجوزات", "الإيرادات", "المصروفات", "الأرباح"],
        rows: locationPerf.map((l) => [
          l.name,
          l.roomCount,
          l.bookings,
          l.revenue.toFixed(3),
          l.expenses.toFixed(3),
          l.profit.toFixed(3),
        ]),
      },
      {
        title: "أداء الغرف",
        headers: ["الغرفة", "الموقع", "الحجوزات", "الإيرادات", "آخر حجز"],
        rows: roomPerf.rows.map((r) => [
          r.roomNumber,
          r.locationName,
          r.totalBookings,
          r.revenue.toFixed(3),
          r.lastBookingDate ? formatDate(r.lastBookingDate) : "—",
        ]),
      },
    ];
  }

  return (
    <div>
      <PageHeader
        title="التقارير والتحليلات"
        subtitle="أداء النشاط والربحية"
        action={
          isAdmin ? (
            <div className="flex gap-2">
              <button
                onClick={() => exportToPdf(buildTables(), "rental-reports")}
                className="btn-secondary"
              >
                تصدير PDF
              </button>
              <button
                onClick={() => exportToExcel(buildTables(), "rental-reports")}
                className="btn-secondary"
              >
                تصدير Excel
              </button>
            </div>
          ) : null
        }
      />

      <MonthlyStatementSection locations={locations} isAdmin={isAdmin} />

      {/* Financial */}
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-slate-500">
        التقرير المالي
      </h2>
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="إجمالي الإيرادات"
          value={formatCurrency(financial.totalRevenue)}
          accent="green"
        />
        <StatCard
          label="إجمالي المصروفات"
          value={formatCurrency(financial.totalExpenses)}
          accent="red"
        />
        <StatCard
          label="صافي الربح"
          value={formatCurrency(financial.netProfit)}
          accent={financial.netProfit >= 0 ? "green" : "red"}
        />
      </div>

      {/* Monthly comparison */}
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-slate-500">
        المقارنة الشهرية
      </h2>
      <div className="mb-4 card p-5">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="month" fontSize={11} />
            <YAxis fontSize={12} />
            <Tooltip />
            <Legend />
            <Bar name="الإيرادات" dataKey="revenue" fill="#2563eb" radius={[4, 4, 0, 0]} />
            <Bar name="المصروفات" dataKey="expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
            <Bar name="الأرباح" dataKey="profit" fill="#22c55e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mb-8 table-wrap">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">الشهر</th>
              <th className="th">الحجوزات</th>
              <th className="th">الإيرادات</th>
              <th className="th">المصروفات</th>
              <th className="th">الأرباح</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {monthly.map((m) => (
              <tr key={m.month}>
                <td className="td font-medium">{m.month}</td>
                <td className="td">{m.bookings}</td>
                <td className="td">{formatCurrency(m.revenue)}</td>
                <td className="td">{formatCurrency(m.expenses)}</td>
                <td
                  className={`td font-medium ${
                    m.profit >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {formatCurrency(m.profit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Location performance */}
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-slate-500">
        أداء المواقع
      </h2>
      <div className="mb-8 table-wrap">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">الموقع</th>
              <th className="th">الغرف</th>
              <th className="th">الحجوزات</th>
              <th className="th">الإيرادات</th>
              <th className="th">المصروفات</th>
              <th className="th">الأرباح</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {locationPerf.map((l) => (
              <tr key={l.id}>
                <td className="td font-medium">{l.name}</td>
                <td className="td">{l.roomCount}</td>
                <td className="td">{l.bookings}</td>
                <td className="td">{formatCurrency(l.revenue)}</td>
                <td className="td">{formatCurrency(l.expenses)}</td>
                <td
                  className={`td font-medium ${
                    l.profit >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {formatCurrency(l.profit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Room performance */}
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-slate-500">
        أداء الغرف
      </h2>
      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <StatCard
          label="الغرفة الأكثر تأجيراً"
          value={
            roomPerf.mostRented
              ? `${roomPerf.mostRented.locationName} · ${roomPerf.mostRented.roomNumber}`
              : "—"
          }
          hint={
            roomPerf.mostRented
              ? `${roomPerf.mostRented.totalBookings} حجز`
              : undefined
          }
          accent="green"
        />
        <StatCard
          label="الغرفة الأقل تأجيراً"
          value={
            roomPerf.leastRented
              ? `${roomPerf.leastRented.locationName} · ${roomPerf.leastRented.roomNumber}`
              : "—"
          }
          hint={
            roomPerf.leastRented
              ? `${roomPerf.leastRented.totalBookings} حجز`
              : undefined
          }
          accent="amber"
        />
      </div>
      <div className="table-wrap">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">الغرفة</th>
              <th className="th">الموقع</th>
              <th className="th">الحجوزات</th>
              <th className="th">الإيرادات</th>
              <th className="th">آخر حجز</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {roomPerf.rows.map((r) => (
              <tr key={r.id}>
                <td className="td font-medium">{r.roomNumber}</td>
                <td className="td">{r.locationName}</td>
                <td className="td">{r.totalBookings}</td>
                <td className="td">{formatCurrency(r.revenue)}</td>
                <td className="td">
                  {r.lastBookingDate ? formatDate(r.lastBookingDate) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
