"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type MonthPoint = {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
};

const PIE_COLORS = ["#22c55e", "#f59e0b", "#64748b"];

export function DashboardCharts({
  monthly,
  mostRented,
  occupancy,
}: {
  monthly: MonthPoint[];
  mostRented: { name: string; bookings: number }[];
  occupancy: { available: number; booked: number; maintenance: number };
}) {
  const occupancyData = [
    { name: "متاحة", value: occupancy.available },
    { name: "محجوزة", value: occupancy.booked },
    { name: "صيانة", value: occupancy.maintenance },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">
          الإيرادات والمصروفات والأرباح
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="month" fontSize={12} />
            <YAxis fontSize={12} />
            <Tooltip />
            <Legend />
            <Line name="الإيرادات" type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2} />
            <Line name="المصروفات" type="monotone" dataKey="expenses" stroke="#ef4444" strokeWidth={2} />
            <Line name="الأرباح" type="monotone" dataKey="profit" stroke="#22c55e" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="card p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">
          الإيرادات مقابل المصروفات شهرياً
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="month" fontSize={12} />
            <YAxis fontSize={12} />
            <Tooltip />
            <Legend />
            <Bar name="الإيرادات" dataKey="revenue" fill="#2563eb" radius={[4, 4, 0, 0]} />
            <Bar name="المصروفات" dataKey="expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">
          الغرف الأكثر تأجيراً
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={mostRented} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis type="number" fontSize={12} allowDecimals={false} />
            <YAxis type="category" dataKey="name" fontSize={11} width={90} />
            <Tooltip />
            <Bar name="الحجوزات" dataKey="bookings" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-700">
          إشغال الغرف
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={occupancyData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={100}
              label
            >
              {occupancyData.map((_, i) => (
                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
