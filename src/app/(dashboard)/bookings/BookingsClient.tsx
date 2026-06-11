"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { apiClient } from "@/lib/client";
import { calculateTotal, formatCurrency, formatDate, toDateInputValue, bookingOccupiesOn, bookingDays, sortRoomsByLocationAndNumber } from "@/lib/utils";

type BookingType = "DAILY" | "WEEKLY" | "MONTHLY";

type Booking = {
  id: string;
  bookingNumber: string;
  customerName: string;
  customerPhone: string;
  roomId: string;
  roomNumber: string;
  locationName: string;
  bookingType: BookingType;
  startDate: string;
  endDate: string;
  totalAmount: number;
  paidAmount: number;
  paymentMethod: "CASH" | "CARD";
  paymentStatus: string;
  bookingStatus: string;
  notes: string | null;
};

type Customer = { id: string; name: string; phone: string };
type Room = {
  id: string;
  roomNumber: string;
  locationName: string;
  status: "AVAILABLE" | "BOOKED" | "MAINTENANCE";
  dailyPrice: number;
  weeklyPrice: number;
  monthlyPrice: number;
};

export function BookingsClient({
  initial,
  customers,
  rooms,
}: {
  initial: Booking[];
  customers: Customer[];
  rooms: Room[];
}) {
  const router = useRouter();
  const [filterStatus, setFilterStatus] = useState("");
  const [query, setQuery] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);
  const [active, setActive] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const sortedRooms = useMemo(
    () => sortRoomsByLocationAndNumber(rooms),
    [rooms]
  );

  const availableRooms = sortedRooms.filter((r) => r.status === "AVAILABLE");

  const today = toDateInputValue(new Date());
  const tomorrow = toDateInputValue(new Date(Date.now() + 86400000));

  const [boardMode, setBoardMode] = useState<"today" | "tomorrow" | "custom">(
    "today"
  );
  const [boardDate, setBoardDate] = useState(today);
  const [boardLocation, setBoardLocation] = useState("");

  const [form, setForm] = useState({
    customerPhone: "",
    customerName: "",
    roomId: availableRooms[0]?.id ?? "",
    bookingType: "DAILY" as BookingType,
    startDate: today,
    endDate: tomorrow,
    paymentMethod: "CARD" as "CASH" | "CARD",
    paymentStatus: "PAID" as "PAID" | "UNPAID" | "PARTIALLY_PAID",
    paidAmount: "0",
    totalAmount: "",
    priceEdited: false,
    notes: "",
  });

  const daysBetween = (a: string, b: string) => bookingDays(a, b);

  const [payForm, setPayForm] = useState({ amount: "", paymentMethod: "CARD" });
  const [changeRoomId, setChangeRoomId] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    bookingType: "DAILY" as BookingType,
    startDate: today,
    endDate: tomorrow,
    totalAmount: "",
    priceEdited: false,
    notes: "",
  });

  const estimatedTotal = useMemo(() => {
    const room = sortedRooms.find((r) => r.id === form.roomId);
    if (!room) return 0;
    return calculateTotal(
      form.bookingType,
      new Date(form.startDate),
      new Date(form.endDate),
      room
    );
  }, [form.roomId, form.bookingType, form.startDate, form.endDate, sortedRooms]);

  const editEstimatedTotal = useMemo(() => {
    const room = active ? sortedRooms.find((r) => r.id === active.roomId) : undefined;
    if (!room) return active?.totalAmount ?? 0;
    return calculateTotal(
      editForm.bookingType,
      new Date(editForm.startDate),
      new Date(editForm.endDate),
      room
    );
  }, [active, editForm, sortedRooms]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initial.filter((b) => {
      if (filterStatus && b.bookingStatus !== filterStatus) return false;
      if (!q) return true;
      return (
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.includes(q) ||
        b.roomNumber.toLowerCase().includes(q) ||
        b.bookingNumber.toLowerCase().includes(q)
      );
    });
  }, [initial, filterStatus, query]);

  function openCreate(presetRoomId?: string, presetStart?: string) {
    setError("");
    const start = presetStart ?? today;
    const roomId =
      presetRoomId && availableRooms.some((r) => r.id === presetRoomId)
        ? presetRoomId
        : (availableRooms[0]?.id ?? "");
    setForm({
      customerPhone: "",
      customerName: "",
      roomId,
      bookingType: "DAILY",
      startDate: start,
      endDate: start,
      paymentMethod: "CARD",
      paymentStatus: "PAID",
      paidAmount: "0",
      totalAmount: "",
      priceEdited: false,
      notes: "",
    });
    setCreateOpen(true);
  }

  // Final total: a manually-entered price wins, otherwise the auto estimate.
  const createTotal = form.priceEdited
    ? Number(form.totalAmount) || 0
    : estimatedTotal;
  const createDays = daysBetween(form.startDate, form.endDate);

  // Typing a known phone number auto-fills the customer's saved name.
  function handlePhoneChange(phone: string) {
    const match = customers.find((c) => c.phone === phone.trim());
    setForm((f) => ({
      ...f,
      customerPhone: phone,
      customerName: match ? match.name : f.customerName,
    }));
  }

  // --- Availability board ---
  const locationNames = useMemo(
    () => Array.from(new Set(sortedRooms.map((r) => r.locationName))).sort(),
    [sortedRooms]
  );

  const boardSelectedDate =
    boardMode === "today" ? today : boardMode === "tomorrow" ? tomorrow : boardDate;

  const occupiesOn = (b: Booking, dateStr: string) =>
    b.bookingStatus === "ACTIVE" &&
    bookingOccupiesOn(b.startDate, b.endDate, dateStr);

  const roomStateFor = (
    room: Room
  ): { state: "available" | "booked" | "maintenance"; booking?: Booking } => {
    if (room.status === "MAINTENANCE") return { state: "maintenance" };
    const booking = initial.find(
      (b) => b.roomId === room.id && occupiesOn(b, boardSelectedDate)
    );
    return booking ? { state: "booked", booking } : { state: "available" };
  };

  const boardRooms = useMemo(
    () =>
      sortRoomsByLocationAndNumber(
        sortedRooms.filter(
          (r) => !boardLocation || r.locationName === boardLocation
        )
      ),
    [sortedRooms, boardLocation]
  );

  async function createBooking() {
    if (!form.customerPhone.trim()) {
      setError("أدخل رقم هاتف العميل");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const paid =
        form.paymentStatus === "PAID"
          ? createTotal
          : form.paymentStatus === "PARTIALLY_PAID"
            ? Number(form.paidAmount)
            : 0;
      const res = await apiClient.post<{ notification?: { sent: boolean } }>(
        "/api/bookings",
        {
          customerPhone: form.customerPhone,
          customerName: form.customerName,
          roomId: form.roomId,
          bookingType: form.bookingType,
          startDate: form.startDate,
          endDate: form.endDate,
          paymentMethod: form.paymentMethod,
          paymentStatus: form.paymentStatus,
          paidAmount: paid,
          totalAmount: createTotal,
          notes: form.notes,
        }
      );
      setCreateOpen(false);
      router.refresh();
      if (res.notification && !res.notification.sent) {
        // Non-fatal: notification not sent (Twilio not configured)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل إنشاء الحجز");
    } finally {
      setSaving(false);
    }
  }

  async function checkout(b: Booking) {
    if (!confirm(`تسجيل مغادرة ${b.customerName} من الغرفة ${b.roomNumber}؟`)) return;
    try {
      await apiClient.post(`/api/bookings/${b.id}/checkout`);
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "فشل تسجيل المغادرة");
    }
  }

  async function cancel(b: Booking) {
    if (!confirm(`إلغاء الحجز ${b.bookingNumber}؟`)) return;
    try {
      await apiClient.post(`/api/bookings/${b.id}/cancel`);
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "فشل الإلغاء");
    }
  }

  function openEdit(b: Booking) {
    setActive(b);
    setEditForm({
      bookingType: b.bookingType,
      startDate: toDateInputValue(b.startDate),
      endDate: toDateInputValue(b.endDate),
      totalAmount: String(b.totalAmount),
      priceEdited: true,
      notes: b.notes ?? "",
    });
    setError("");
    setEditOpen(true);
  }

  async function saveEdit() {
    if (!active) return;
    setSaving(true);
    setError("");
    try {
      const editTotal = editForm.priceEdited
        ? Number(editForm.totalAmount) || 0
        : editEstimatedTotal;
      await apiClient.patch(`/api/bookings/${active.id}`, {
        bookingType: editForm.bookingType,
        startDate: editForm.startDate,
        endDate: editForm.endDate,
        totalAmount: editTotal,
        notes: editForm.notes,
      });
      setEditOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل تحديث الحجز");
    } finally {
      setSaving(false);
    }
  }

  function openPay(b: Booking) {
    setActive(b);
    setPayForm({
      amount: String(Math.max(0, b.totalAmount - b.paidAmount).toFixed(3)),
      paymentMethod: b.paymentMethod,
    });
    setError("");
    setPayOpen(true);
  }

  async function addPayment() {
    if (!active) return;
    setSaving(true);
    setError("");
    try {
      await apiClient.post(`/api/bookings/${active.id}/payments`, {
        amount: Number(payForm.amount),
        paymentMethod: payForm.paymentMethod,
      });
      setPayOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل إضافة الدفعة");
    } finally {
      setSaving(false);
    }
  }

  function openChange(b: Booking) {
    setActive(b);
    setChangeRoomId(availableRooms[0]?.id ?? "");
    setError("");
    setChangeOpen(true);
  }

  async function changeRoom() {
    if (!active) return;
    setSaving(true);
    setError("");
    try {
      await apiClient.post(`/api/bookings/${active.id}/change-room`, {
        newRoomId: changeRoomId,
      });
      setChangeOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل تغيير الغرفة");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="الحجوزات"
        subtitle="إنشاء وإدارة حجوزات الغرف"
        action={
          <button
            onClick={() => openCreate()}
            disabled={availableRooms.length === 0}
            className="btn-primary"
          >
            + حجز جديد
          </button>
        }
      />

      {/* Room availability board */}
      <div className="card mb-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-800">
            توفّر الغرف
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex overflow-hidden rounded-lg border border-slate-300">
              {(["today", "tomorrow", "custom"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setBoardMode(m)}
                  className={`px-3 py-1.5 text-sm ${
                    boardMode === m
                      ? "bg-brand-600 text-white"
                      : "bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {m === "today"
                    ? "اليوم"
                    : m === "tomorrow"
                      ? "غداً"
                      : "اختر تاريخاً"}
                </button>
              ))}
            </div>
            {boardMode === "custom" && (
              <input
                type="date"
                className="input max-w-[160px]"
                value={boardDate}
                onChange={(e) => setBoardDate(e.target.value)}
              />
            )}
            <select
              className="input max-w-[180px]"
              value={boardLocation}
              onChange={(e) => setBoardLocation(e.target.value)}
            >
              <option value="">كل المواقع</option>
              {locationNames.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-green-500" /> متاحة
          </span>
          <span className="flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-red-500" /> محجوزة
          </span>
          <span className="flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-slate-400" /> صيانة
          </span>
          <span className="ms-auto font-medium text-slate-600">
            {boardMode === "today"
              ? "اليوم"
              : boardMode === "tomorrow"
                ? "غداً"
                : formatDate(boardSelectedDate)}
          </span>
        </div>

        {boardRooms.length === 0 ? (
          <p className="py-6 text-center text-slate-400">لا توجد غرف بعد.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {boardRooms.map((room) => {
              const { state, booking } = roomStateFor(room);
              const styles =
                state === "available"
                  ? "border-green-300 bg-green-50 hover:bg-green-100 cursor-pointer"
                  : state === "booked"
                    ? "border-red-300 bg-red-50 cursor-default"
                    : "border-slate-300 bg-slate-100 cursor-default";
              const dot =
                state === "available"
                  ? "bg-green-500"
                  : state === "booked"
                    ? "bg-red-500"
                    : "bg-slate-400";
              return (
                <button
                  key={room.id}
                  type="button"
                  disabled={state !== "available"}
                  onClick={() =>
                    state === "available" &&
                    openCreate(room.id, boardSelectedDate)
                  }
                  title={
                    state === "booked" && booking
                      ? `محجوزة بواسطة ${booking.customerName} حتى ${formatDate(booking.endDate)}`
                      : state === "maintenance"
                        ? "تحت الصيانة"
                        : "متاحة — اضغط للحجز"
                  }
                  className={`rounded-lg border p-3 text-start transition-colors ${styles}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">
                      {room.roomNumber}
                    </span>
                    <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
                  </div>
                  <p className="truncate text-xs text-slate-500">
                    {room.locationName}
                  </p>
                  {state === "booked" && booking ? (
                    <p className="mt-1 truncate text-[11px] text-red-600">
                      {booking.customerName}
                    </p>
                  ) : state === "maintenance" ? (
                    <p className="mt-1 text-[11px] text-slate-500">صيانة</p>
                  ) : (
                    <p className="mt-1 text-[11px] text-green-700">متاحة</p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          className="input max-w-xs"
          placeholder="ابحث في الحجوزات…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="input max-w-xs"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">كل الحالات</option>
          <option value="ACTIVE">نشط</option>
          <option value="COMPLETED">مكتمل</option>
          <option value="CANCELLED">ملغي</option>
          <option value="CHANGED">تم التغيير</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">رقم الحجز</th>
              <th className="th">العميل</th>
              <th className="th">الغرفة</th>
              <th className="th">النوع</th>
              <th className="th">التواريخ</th>
              <th className="th">المبلغ</th>
              <th className="th">الدفع</th>
              <th className="th">الحالة</th>
              <th className="th text-end">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td className="td text-center text-slate-400" colSpan={9}>
                  لا توجد حجوزات.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="td font-mono text-xs">{b.bookingNumber}</td>
                  <td className="td">
                    <div className="font-medium text-slate-800">
                      {b.customerName}
                    </div>
                    <div className="text-xs text-slate-400">{b.customerPhone}</div>
                  </td>
                  <td className="td">
                    {b.locationName} · {b.roomNumber}
                  </td>
                  <td className="td">
                    <StatusBadge value={b.bookingType} />
                  </td>
                  <td className="td text-xs">
                    {formatDate(b.startDate)}
                    <br />→ {formatDate(b.endDate)}
                  </td>
                  <td className="td">
                    <div>{formatCurrency(b.totalAmount)}</div>
                    {b.paidAmount < b.totalAmount && (
                      <div className="text-xs text-red-500">
                        المتبقي {formatCurrency(b.totalAmount - b.paidAmount)}
                      </div>
                    )}
                  </td>
                  <td className="td">
                    <StatusBadge value={b.paymentStatus} />
                  </td>
                  <td className="td">
                    <StatusBadge value={b.bookingStatus} />
                  </td>
                  <td className="td text-end">
                    <div className="flex flex-wrap justify-end gap-1">
                      {b.bookingStatus === "ACTIVE" && (
                        <>
                          <button
                            onClick={() => checkout(b)}
                            className="rounded-md bg-green-600 px-2 py-1 text-xs font-medium text-white hover:bg-green-700"
                          >
                            مغادرة
                          </button>
                          <button
                            onClick={() => openEdit(b)}
                            className="btn-ghost px-2 py-1 text-xs"
                          >
                            تعديل
                          </button>
                          <button
                            onClick={() => openChange(b)}
                            className="btn-ghost px-2 py-1 text-xs"
                          >
                            تغيير الغرفة
                          </button>
                          <button
                            onClick={() => cancel(b)}
                            className="px-2 py-1 text-xs font-medium text-red-600 hover:underline"
                          >
                            إلغاء
                          </button>
                        </>
                      )}
                      {b.paymentStatus !== "PAID" &&
                        b.bookingStatus !== "CANCELLED" && (
                          <button
                            onClick={() => openPay(b)}
                            className="btn-ghost px-2 py-1 text-xs"
                          >
                            إضافة دفعة
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create booking */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="حجز جديد"
        size="lg"
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">هاتف العميل</label>
              <input
                className="input"
                list="customer-phones"
                value={form.customerPhone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="+9689…"
                autoFocus
              />
              <datalist id="customer-phones">
                {customers.map((c) => (
                  <option key={c.id} value={c.phone}>
                    {c.name}
                  </option>
                ))}
              </datalist>
            </div>
            <div>
              <label className="label">اسم العميل (اختياري)</label>
              <input
                className="input"
                value={form.customerName}
                onChange={(e) =>
                  setForm({ ...form, customerName: e.target.value })
                }
                placeholder="اسم النزيل"
              />
            </div>
            <div>
              <label className="label">الغرفة (المتاحة)</label>
              <select
                className="input"
                value={form.roomId}
                onChange={(e) => setForm({ ...form, roomId: e.target.value })}
              >
                {availableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.locationName} · {r.roomNumber}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">النوع</label>
              <select
                className="input"
                value={form.bookingType}
                onChange={(e) =>
                  setForm({ ...form, bookingType: e.target.value as BookingType })
                }
              >
                <option value="DAILY">يومي</option>
                <option value="WEEKLY">أسبوعي</option>
                <option value="MONTHLY">شهري</option>
              </select>
            </div>
            <div>
              <label className="label">تاريخ الدخول</label>
              <input
                type="date"
                className="input"
                value={form.startDate}
                onChange={(e) => {
                  const startDate = e.target.value;
                  setForm((f) => ({
                    ...f,
                    startDate,
                    endDate: f.endDate < startDate ? startDate : f.endDate,
                  }));
                }}
              />
            </div>
            <div>
              <label className="label">تاريخ المغادرة</label>
              <input
                type="date"
                className="input"
                min={form.startDate}
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">طريقة الدفع</label>
              <select
                className="input"
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paymentMethod: e.target.value as "CASH" | "CARD",
                  })
                }
              >
                <option value="CARD">بطاقة</option>
                <option value="CASH">نقداً</option>
              </select>
            </div>
            <div>
              <label className="label">حالة الدفع</label>
              <select
                className="input"
                value={form.paymentStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paymentStatus: e.target.value as
                      | "PAID"
                      | "UNPAID"
                      | "PARTIALLY_PAID",
                  })
                }
              >
                <option value="PAID">مدفوع</option>
                <option value="PARTIALLY_PAID">مدفوع جزئياً</option>
                <option value="UNPAID">غير مدفوع</option>
              </select>
            </div>
            {form.paymentStatus === "PARTIALLY_PAID" && (
              <div>
                <label className="label">المبلغ المدفوع</label>
                <input
                  type="number"
                  step="0.001"
                  className="input"
                  value={form.paidAmount}
                  onChange={(e) =>
                    setForm({ ...form, paidAmount: e.target.value })
                  }
                />
              </div>
            )}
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
          <div className="space-y-2 rounded-lg bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <label className="label mb-0">المبلغ الإجمالي (ر.ع.)</label>
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, priceEdited: false, totalAmount: "" })
                }
                className="text-xs font-medium text-brand-600 hover:underline"
                title="استخدام السعر المحسوب تلقائياً"
              >
                تلقائي: {formatCurrency(estimatedTotal)}
              </button>
            </div>
            <input
              type="number"
              step="0.001"
              min="0"
              className="input"
              value={form.priceEdited ? form.totalAmount : String(estimatedTotal)}
              onChange={(e) =>
                setForm({
                  ...form,
                  priceEdited: true,
                  totalAmount: e.target.value,
                })
              }
            />
            <p className="text-xs text-slate-500">
              {createDays} {createDays === 1 ? "يوم" : "أيام"} · ≈{" "}
              {formatCurrency(createTotal / createDays)} لليوم
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setCreateOpen(false)} className="btn-secondary">
              إلغاء
            </button>
            <button
              onClick={createBooking}
              disabled={saving}
              className="btn-primary"
            >
              {saving ? "جارٍ الإنشاء…" : "إنشاء الحجز"}
            </button>
          </div>
        </div>
      </Modal>

      {/* Edit booking */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="تعديل الحجز"
        size="lg"
      >
        {active && (
          <div className="space-y-4">
            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}
            <div className="rounded-lg bg-slate-50 px-4 py-2 text-sm text-slate-500">
              {active.customerName} · {active.locationName} · غرفة{" "}
              {active.roomNumber}
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="label">النوع</label>
                <select
                  className="input"
                  value={editForm.bookingType}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      bookingType: e.target.value as BookingType,
                    })
                  }
                >
                  <option value="DAILY">يومي</option>
                  <option value="WEEKLY">أسبوعي</option>
                  <option value="MONTHLY">شهري</option>
                </select>
              </div>
              <div>
                <label className="label">تاريخ الدخول</label>
                <input
                  type="date"
                  className="input"
                  value={editForm.startDate}
                  onChange={(e) => {
                    const startDate = e.target.value;
                    setEditForm((f) => ({
                      ...f,
                      startDate,
                      endDate: f.endDate < startDate ? startDate : f.endDate,
                    }));
                  }}
                />
              </div>
              <div>
                <label className="label">تاريخ المغادرة</label>
                <input
                  type="date"
                  className="input"
                  min={editForm.startDate}
                  value={editForm.endDate}
                  onChange={(e) =>
                    setEditForm({ ...editForm, endDate: e.target.value })
                  }
                />
              </div>
            </div>
            <div>
              <label className="label">ملاحظات</label>
              <textarea
                className="input"
                rows={2}
                value={editForm.notes}
                onChange={(e) =>
                  setEditForm({ ...editForm, notes: e.target.value })
                }
              />
            </div>
            <div className="space-y-2 rounded-lg bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <label className="label mb-0">المبلغ الإجمالي (ر.ع.)</label>
                <button
                  type="button"
                  onClick={() =>
                    setEditForm({ ...editForm, priceEdited: false, totalAmount: "" })
                  }
                  className="text-xs font-medium text-brand-600 hover:underline"
                  title="استخدام السعر المحسوب تلقائياً"
                >
                  تلقائي: {formatCurrency(editEstimatedTotal)}
                </button>
              </div>
              <input
                type="number"
                step="0.001"
                min="0"
                className="input"
                value={
                  editForm.priceEdited
                    ? editForm.totalAmount
                    : String(editEstimatedTotal)
                }
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    priceEdited: true,
                    totalAmount: e.target.value,
                  })
                }
              />
              <p className="text-xs text-slate-500">
                {daysBetween(editForm.startDate, editForm.endDate)} يوم · ≈{" "}
                {formatCurrency(
                  (editForm.priceEdited
                    ? Number(editForm.totalAmount) || 0
                    : editEstimatedTotal) /
                    daysBetween(editForm.startDate, editForm.endDate)
                )}{" "}
                لليوم
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditOpen(false)} className="btn-secondary">
                إلغاء
              </button>
              <button onClick={saveEdit} disabled={saving} className="btn-primary">
                {saving ? "جارٍ الحفظ…" : "حفظ التغييرات"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add payment */}
      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title="إضافة دفعة"
        size="sm"
      >
        {active && (
          <div className="space-y-4">
            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">الإجمالي</span>
                <span>{formatCurrency(active.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">المدفوع</span>
                <span>{formatCurrency(active.paidAmount)}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-slate-500">المتبقي</span>
                <span>
                  {formatCurrency(active.totalAmount - active.paidAmount)}
                </span>
              </div>
            </div>
            <div>
              <label className="label">المبلغ</label>
              <input
                type="number"
                step="0.001"
                className="input"
                value={payForm.amount}
                onChange={(e) =>
                  setPayForm({ ...payForm, amount: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">الطريقة</label>
              <select
                className="input"
                value={payForm.paymentMethod}
                onChange={(e) =>
                  setPayForm({ ...payForm, paymentMethod: e.target.value })
                }
              >
                <option value="CARD">بطاقة</option>
                <option value="CASH">نقداً</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setPayOpen(false)} className="btn-secondary">
                إلغاء
              </button>
              <button onClick={addPayment} disabled={saving} className="btn-primary">
                {saving ? "جارٍ الحفظ…" : "إضافة دفعة"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Change room */}
      <Modal
        open={changeOpen}
        onClose={() => setChangeOpen(false)}
        title="تغيير الغرفة"
        size="sm"
      >
        {active && (
          <div className="space-y-4">
            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}
            <p className="text-sm text-slate-500">
              نقل <strong>{active.customerName}</strong> من الغرفة{" "}
              {active.roomNumber} إلى:
            </p>
            <select
              className="input"
              value={changeRoomId}
              onChange={(e) => setChangeRoomId(e.target.value)}
            >
              {availableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.locationName} · {r.roomNumber}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setChangeOpen(false)} className="btn-secondary">
                إلغاء
              </button>
              <button onClick={changeRoom} disabled={saving} className="btn-primary">
                {saving ? "جارٍ الحفظ…" : "تأكيد"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
