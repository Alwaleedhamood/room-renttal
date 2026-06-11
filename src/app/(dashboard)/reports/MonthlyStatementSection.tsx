"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/client";
import { exportMonthlyStatementExcel } from "@/lib/export";
import {
  entryPaymentDisplay,
  type MonthlyStatementCell,
  type MonthlyStatementEntry,
} from "@/lib/monthly-statement";
import { formatCurrency } from "@/lib/utils";

type Location = { id: string; name: string };

type StatementCell = MonthlyStatementCell;

type Statement = {
  year: number;
  month: number;
  monthLabel: string;
  locationName: string | null;
  rooms: {
    id: string;
    roomNumber: string;
    locationName: string;
    label: string;
    monthTotal: number;
  }[];
  days: {
    dateLabel: string;
    dayName: string;
    rooms: Record<string, StatementCell>;
    dailyTotal: number;
    cardTotal: number;
    cashTotal: number;
  }[];
  grandTotal: number;
  totalCard: number;
  totalCash: number;
};

function paymentCellValue(entry: MonthlyStatementEntry): string | number {
  return entryPaymentDisplay(entry);
}

function roomCellsClass(booked: boolean): string {
  return booked
    ? "bg-green-800 text-green-50"
    : "bg-red-800 text-red-50";
}

function CellStack({
  lines,
  className = "",
}: {
  lines: (string | number)[];
  className?: string;
}) {
  if (lines.length === 0) return null;
  if (lines.length === 1) {
    return <span className={className}>{lines[0]}</span>;
  }
  return (
    <div className={`flex flex-col gap-0.5 py-0.5 ${className}`}>
      {lines.map((line, i) => (
        <span key={i} className="block leading-tight">
          {line}
        </span>
      ))}
    </div>
  );
}

function RoomColumns({
  cell,
  isLastRoom,
}: {
  cell: StatementCell | undefined;
  isLastRoom: boolean;
}) {
  const entries = cell?.entries ?? [];
  const group = roomCellsClass(!!cell?.booked);
  const divider = "border-s-2 border-s-slate-300";
  const rowBorder = "border-b border-slate-100";
  return (
    <>
      <td className={`td min-w-[3rem] text-center align-top ${group} ${divider} ${rowBorder}`}>
        <CellStack lines={entries.map(() => "@")} />
      </td>
      <td className={`td min-w-[3.5rem] text-center align-top font-semibold ${group} ${rowBorder}`}>
        <CellStack lines={entries.map(paymentCellValue).filter((v) => v !== "")} />
      </td>
      <td className={`td min-w-[3.5rem] text-center align-top ${group} ${rowBorder}`}>
        <CellStack lines={entries.map((e) => e.amount).filter((v) => v > 0)} />
      </td>
      <td
        className={`td min-w-[6.5rem] whitespace-nowrap px-2 text-[10px] align-top ${group} ${rowBorder} ${
          isLastRoom ? "border-e-2 border-e-slate-300" : ""
        }`}
        dir="ltr"
      >
        <CellStack lines={entries.map((e) => e.phone ?? "").filter(Boolean)} />
      </td>
    </>
  );
}

export function MonthlyStatementSection({
  locations,
  isAdmin,
}: {
  locations: Location[];
  isAdmin: boolean;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "");
  const [data, setData] = useState<Statement | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const years = useMemo(() => {
    const y = now.getFullYear();
    return [y - 1, y, y + 1];
  }, [now]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const q = new URLSearchParams({
          year: String(year),
          month: String(month),
        });
        if (locationId) q.set("locationId", locationId);
        const res = await apiClient.get<Statement>(
          `/api/reports/monthly-statement?${q}`
        );
        if (!cancelled) setData(res);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "فشل تحميل الكشف");
          setData(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [year, month, locationId]);

  return (
    <section className="mb-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">الكشف الشهري</h2>
          <p className="text-sm text-slate-500">
            المبلغ الكامل في «المبلغ» — في «الدفع» يظهر مبلغ الكاش فقط، والدخل
            اليومي مجموع كامل + كاش العامل
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="input w-28"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                شهر {m}
              </option>
            ))}
          </select>
          <select
            className="input w-28"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <select
            className="input max-w-[180px]"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
          >
            <option value="">كل المواقع</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          {isAdmin && data && (
            <button
              type="button"
              onClick={() =>
                exportMonthlyStatementExcel(
                  data,
                  `كشف-${data.monthLabel}${data.locationName ? `-${data.locationName}` : ""}`
                )
              }
              className="btn-secondary"
            >
              تصدير Excel
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card p-10 text-center text-slate-400">جارٍ التحميل…</div>
      ) : !data || data.rooms.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          لا توجد غرف لعرض الكشف.
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-4 text-sm">
            <span>
              <strong>الشهر:</strong> {data.monthLabel}
            </span>
            {data.locationName && (
              <span>
                <strong>الموقع:</strong> {data.locationName}
              </span>
            )}
            <span>
              <strong>الإجمالي:</strong> {formatCurrency(data.grandTotal)}
            </span>
            <span className="text-green-700">
              <strong>كاش العامل:</strong> {formatCurrency(data.totalCash)}
            </span>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-6 rounded border border-red-900 bg-red-800" />
              فارغ / متاح
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-6 rounded border border-green-900 bg-green-800" />
              محجوز
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-max min-w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th
                    className="sticky start-0 z-30 min-w-[4.5rem] border-b border-slate-200 bg-slate-100 px-3 py-2 text-start font-semibold text-slate-700"
                    rowSpan={2}
                  >
                    التاريخ
                  </th>
                  {data.rooms.map((room, i) => (
                    <th
                      key={room.id}
                      colSpan={4}
                      className={`border-b border-s border-slate-300 px-2 py-2 text-center text-sm font-bold text-slate-800 ${
                        i === 0 ? "border-s-2 border-s-slate-300" : "border-s-2 border-s-slate-300"
                      }`}
                    >
                      {room.label}
                    </th>
                  ))}
                  <th
                    colSpan={3}
                    className="border-s-2 border-slate-400 border-b border-slate-200 bg-slate-200 px-2 py-2 text-center text-sm font-bold text-slate-800"
                  >
                    الملخص اليومي
                  </th>
                </tr>
                <tr className="bg-slate-50 text-[11px] text-slate-600">
                  {data.rooms.map((room, i) => (
                    <Fragment key={room.id}>
                      <th
                        className="min-w-[3rem] border-b border-s border-slate-200 border-s-2 border-s-slate-300 px-1 py-1.5 font-semibold"
                      >
                        حجز
                      </th>
                      <th className="min-w-[3.5rem] border-b border-slate-200 px-1 py-1.5 font-semibold">
                        دفع
                      </th>
                      <th className="min-w-[3.5rem] border-b border-slate-200 px-1 py-1.5 font-semibold">
                        مبلغ
                      </th>
                      <th className="min-w-[6.5rem] border-b border-e-2 border-e-slate-300 border-s border-slate-200 px-1 py-1.5 font-semibold">
                        هاتف
                      </th>
                    </Fragment>
                  ))}
                  <th className="min-w-[4rem] border-s-2 border-s-slate-400 border-b border-slate-200 px-2 py-1.5 font-semibold">
                    اليوم
                  </th>
                  <th className="min-w-[4.5rem] border-b border-slate-200 px-2 py-1.5 font-semibold">
                    الدخل
                  </th>
                  <th className="min-w-[4.5rem] border-b border-slate-200 bg-green-100/80 px-2 py-1.5 font-semibold text-green-900">
                    كاش العامل
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.days.map((day, rowIdx) => (
                  <tr
                    key={day.dateLabel}
                    className={rowIdx % 2 === 0 ? "bg-white" : "bg-slate-50/50"}
                  >
                    <td className="sticky start-0 z-20 border-b border-slate-100 bg-white px-3 py-2 font-medium text-slate-800 shadow-[4px_0_6px_-2px_rgba(0,0,0,0.08)]">
                      {day.dateLabel}
                    </td>
                    {data.rooms.map((room, i) => (
                      <RoomColumns
                        key={room.id}
                        cell={day.rooms[room.id]}
                        isLastRoom={i === data.rooms.length - 1}
                      />
                    ))}
                    <td className="td min-w-[4rem] border-s-2 border-s-slate-400 border-b border-slate-100 px-2 text-center">
                      {day.dayName}
                    </td>
                    <td className="td min-w-[4.5rem] border-b border-slate-100 px-2 text-center font-bold text-slate-800">
                      {day.dailyTotal || "—"}
                    </td>
                    <td className="td min-w-[4.5rem] border-b border-slate-100 bg-green-50 px-2 text-center font-semibold text-green-800">
                      {day.cashTotal || "—"}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-200 font-bold text-slate-800">
                  <td className="sticky start-0 z-20 bg-slate-200 px-3 py-2">
                    الدخل الكلي
                  </td>
                  {data.rooms.map((room) => (
                    <Fragment key={room.id}>
                      <td colSpan={3} className="border-s-2 border-s-slate-300" />
                      <td className="td border-e-2 border-e-slate-300 px-2 text-center">
                        {room.monthTotal || "—"}
                      </td>
                    </Fragment>
                  ))}
                  <td className="border-s-2 border-s-slate-400" />
                  <td className="td px-2 text-center">{data.grandTotal}</td>
                  <td className="td bg-green-100 px-2 text-center text-green-900">
                    {data.totalCash}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
