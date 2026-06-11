import { z } from "zod";

export const locationSchema = z.object({
  name: z.string().trim().min(1, "الاسم مطلوب").max(100),
});

export const roomSchema = z.object({
  roomNumber: z.string().trim().min(1, "رقم الغرفة مطلوب").max(50),
  locationId: z.string().min(1, "الموقع مطلوب"),
  dailyPrice: z.coerce.number().min(0),
  weeklyPrice: z.coerce.number().min(0),
  monthlyPrice: z.coerce.number().min(0),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  status: z.enum(["AVAILABLE", "BOOKED", "MAINTENANCE"]).optional(),
});

export const roomStatusSchema = z.object({
  status: z.enum(["AVAILABLE", "BOOKED", "MAINTENANCE"]),
});

export const customerSchema = z.object({
  name: z.string().trim().min(1, "الاسم مطلوب").max(120),
  phone: z.string().trim().min(3, "رقم الهاتف مطلوب").max(30),
  nationalId: z.string().trim().max(40).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

const bookingBaseSchema = z.object({
  customerId: z.string().optional().or(z.literal("")),
  customerPhone: z.string().trim().max(30).optional().or(z.literal("")),
  customerName: z.string().trim().max(120).optional().or(z.literal("")),
  roomId: z.string().min(1, "الغرفة مطلوبة"),
  bookingType: z.enum(["DAILY", "WEEKLY", "MONTHLY"]),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  paymentMethod: z.enum(["CASH", "CARD"]).default("CARD"),
  paymentStatus: z.enum(["PAID", "UNPAID", "PARTIALLY_PAID"]).default("PAID"),
  paidAmount: z.coerce.number().min(0).default(0),
  totalAmount: z.coerce.number().min(0).optional(),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const bookingSchema = bookingBaseSchema.refine(
  (data) => data.endDate >= data.startDate,
  {
    message: "تاريخ المغادرة لا يمكن أن يكون قبل تاريخ الدخول",
    path: ["endDate"],
  }
);

export const bookingUpdateSchema = bookingBaseSchema.partial();

export const changeRoomSchema = z.object({
  newRoomId: z.string().min(1, "الغرفة الجديدة مطلوبة"),
});

export const paymentSchema = z.object({
  amount: z.coerce.number().min(0.001, "يجب أن يكون المبلغ أكبر من 0"),
  paymentMethod: z.enum(["CASH", "CARD"]).default("CARD"),
});

export const expenseSchema = z.object({
  title: z.string().trim().min(1, "العنوان مطلوب").max(120),
  category: z.enum([
    "ELECTRICITY",
    "WATER",
    "INTERNET",
    "MAINTENANCE",
    "CLEANING",
    "FURNITURE",
    "SALARIES",
    "SUPPLIES",
    "OTHER",
  ]),
  amount: z.coerce.number().min(0),
  expenseDate: z.coerce.date(),
  locationId: z.string().optional().or(z.literal("")),
  roomId: z.string().optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const userSchema = z.object({
  name: z.string().trim().min(1, "الاسم مطلوب").max(120),
  email: z.string().trim().email("بريد إلكتروني صحيح مطلوب"),
  password: z.string().min(6, "يجب ألا تقل كلمة المرور عن 6 أحرف").optional(),
  role: z.enum(["ADMIN", "EMPLOYEE"]).default("EMPLOYEE"),
});
