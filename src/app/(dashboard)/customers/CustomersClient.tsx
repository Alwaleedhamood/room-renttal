"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { apiClient } from "@/lib/client";
import { formatCurrency, formatDate } from "@/lib/utils";

type Customer = {
  id: string;
  name: string;
  phone: string;
  nationalId: string | null;
  notes: string | null;
  bookingCount: number;
};

type BookingHistory = {
  id: string;
  bookingNumber: string;
  bookingType: string;
  bookingStatus: string;
  paymentStatus: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  room: { roomNumber: string; location: { name: string } };
};

const EMPTY = { name: "", phone: "", nationalId: "", notes: "" };

export function CustomersClient({ initial }: { initial: Customer[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);
  const [history, setHistory] = useState<BookingHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return initial;
    return initial.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.nationalId ?? "").includes(q)
    );
  }, [initial, query]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY });
    setError("");
    setOpen(true);
  }

  function openEdit(c: Customer) {
    setEditing(c);
    setForm({
      name: c.name,
      phone: c.phone,
      nationalId: c.nationalId ?? "",
      notes: c.notes ?? "",
    });
    setError("");
    setOpen(true);
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      if (editing) {
        await apiClient.patch(`/api/customers/${editing.id}`, form);
      } else {
        await apiClient.post("/api/customers", form);
      }
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل الحفظ");
    } finally {
      setSaving(false);
    }
  }

  async function remove(c: Customer) {
    if (!confirm(`حذف العميل "${c.name}" وجميع حجوزاته؟`)) return;
    try {
      await apiClient.delete(`/api/customers/${c.id}`);
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "فشل الحذف");
    }
  }

  async function viewHistory(c: Customer) {
    setHistoryCustomer(c);
    setHistoryOpen(true);
    setLoadingHistory(true);
    try {
      const data = await apiClient.get<{ bookings: BookingHistory[] }>(
        `/api/customers/${c.id}`
      );
      setHistory(data.bookings ?? []);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="العملاء"
        subtitle="إدارة سجلات العملاء وعرض سجل الحجوزات"
        action={
          <button onClick={openCreate} className="btn-primary">
            + إضافة عميل
          </button>
        }
      />

      <div className="mb-4">
        <input
          className="input max-w-md"
          placeholder="ابحث بالاسم أو الهاتف أو الرقم المدني…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="table-wrap">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">الاسم</th>
              <th className="th">الهاتف</th>
              <th className="th">الرقم المدني</th>
              <th className="th">الحجوزات</th>
              <th className="th text-end">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td className="td text-center text-slate-400" colSpan={5}>
                  لا يوجد عملاء.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="td font-medium text-slate-800">{c.name}</td>
                  <td className="td">{c.phone}</td>
                  <td className="td">{c.nationalId ?? "—"}</td>
                  <td className="td">{c.bookingCount}</td>
                  <td className="td text-end">
                    <button
                      onClick={() => viewHistory(c)}
                      className="btn-ghost px-2 py-1 text-xs"
                    >
                      السجل
                    </button>
                    <button
                      onClick={() => openEdit(c)}
                      className="btn-ghost px-2 py-1 text-xs"
                    >
                      تعديل
                    </button>
                    <button
                      onClick={() => remove(c)}
                      className="px-2 py-1 text-xs font-medium text-red-600 hover:underline"
                    >
                      حذف
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "تعديل العميل" : "إضافة عميل"}
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="label">الاسم الكامل</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">رقم الهاتف</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="label">الرقم المدني (اختياري)</label>
              <input
                className="input"
                value={form.nationalId}
                onChange={(e) =>
                  setForm({ ...form, nationalId: e.target.value })
                }
              />
            </div>
          </div>
          <div>
            <label className="label">ملاحظات</label>
            <textarea
              className="input"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="btn-secondary">
              إلغاء
            </button>
            <button onClick={save} disabled={saving} className="btn-primary">
              {saving ? "جارٍ الحفظ…" : "حفظ"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={`سجل الحجوزات — ${historyCustomer?.name ?? ""}`}
        size="lg"
      >
        {loadingHistory ? (
          <p className="py-6 text-center text-slate-400">جارٍ التحميل…</p>
        ) : history.length === 0 ? (
          <p className="py-6 text-center text-slate-400">لا توجد حجوزات بعد.</p>
        ) : (
          <div className="space-y-2">
            {history.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3"
              >
                <div>
                  <p className="font-medium text-slate-800">
                    {b.room.location.name} · غرفة {b.room.roomNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {b.bookingNumber} · {formatDate(b.startDate)} →{" "}
                    {formatDate(b.endDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">
                    {formatCurrency(b.totalAmount)}
                  </span>
                  <StatusBadge value={b.bookingStatus} />
                  <StatusBadge value={b.paymentStatus} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
