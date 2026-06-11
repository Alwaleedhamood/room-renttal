"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { apiClient } from "@/lib/client";
import { formatDate } from "@/lib/utils";

type User = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "EMPLOYEE";
  createdAt: string;
};

const EMPTY = {
  name: "",
  email: "",
  password: "",
  role: "EMPLOYEE" as "ADMIN" | "EMPLOYEE",
};

export function EmployeesClient({
  initial,
  currentUserId,
}: {
  initial: User[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY });
    setError("");
    setOpen(true);
  }

  function openEdit(u: User) {
    setEditing(u);
    setForm({ name: u.name, email: u.email, password: "", role: u.role });
    setError("");
    setOpen(true);
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const payload: Record<string, unknown> = {
        name: form.name,
        email: form.email,
        role: form.role,
      };
      if (form.password) payload.password = form.password;

      if (editing) {
        await apiClient.patch(`/api/users/${editing.id}`, payload);
      } else {
        await apiClient.post("/api/users", payload);
      }
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل الحفظ");
    } finally {
      setSaving(false);
    }
  }

  async function remove(u: User) {
    if (!confirm(`حذف المستخدم "${u.name}"؟`)) return;
    try {
      await apiClient.delete(`/api/users/${u.id}`);
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "فشل الحذف");
    }
  }

  return (
    <div>
      <PageHeader
        title="الموظفون"
        subtitle="إدارة مستخدمي النظام وصلاحيات الوصول"
        action={
          <button onClick={openCreate} className="btn-primary">
            + إضافة موظف
          </button>
        }
      />

      <div className="table-wrap">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">الاسم</th>
              <th className="th">البريد الإلكتروني</th>
              <th className="th">الدور</th>
              <th className="th">تاريخ الإنشاء</th>
              <th className="th text-end">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {initial.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="td font-medium text-slate-800">
                  {u.name}
                  {u.id === currentUserId && (
                    <span className="ms-2 text-xs text-slate-400">(أنت)</span>
                  )}
                </td>
                <td className="td">{u.email}</td>
                <td className="td">
                  <StatusBadge value={u.role} />
                </td>
                <td className="td">{formatDate(u.createdAt)}</td>
                <td className="td text-end">
                  <button
                    onClick={() => openEdit(u)}
                    className="btn-ghost px-2 py-1 text-xs"
                  >
                    تعديل
                  </button>
                  {u.id !== currentUserId && (
                    <button
                      onClick={() => remove(u)}
                      className="px-2 py-1 text-xs font-medium text-red-600 hover:underline"
                    >
                      حذف
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "تعديل موظف" : "إضافة موظف"}
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="label">الاسم</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">البريد الإلكتروني</label>
            <input
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">
                كلمة المرور{editing ? " (اتركها فارغة للإبقاء عليها)" : ""}
              </label>
              <input
                type="password"
                className="input"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">الدور</label>
              <select
                className="input"
                value={form.role}
                onChange={(e) =>
                  setForm({
                    ...form,
                    role: e.target.value as "ADMIN" | "EMPLOYEE",
                  })
                }
              >
                <option value="EMPLOYEE">موظف</option>
                <option value="ADMIN">مدير</option>
              </select>
            </div>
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
    </div>
  );
}
