import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(12, 0, 0, 0);
  return d;
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

async function main() {
  console.log("Seeding database...");

  // --- Users ---
  const adminPassword = await bcrypt.hash("admin123", 10);
  const employeePassword = await bcrypt.hash("employee123", 10);

  await prisma.user.upsert({
    where: { email: "admin@rental.com" },
    update: {},
    create: {
      name: "System Admin",
      email: "admin@rental.com",
      password: adminPassword,
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "employee@rental.com" },
    update: {},
    create: {
      name: "Front Desk",
      email: "employee@rental.com",
      password: employeePassword,
      role: "EMPLOYEE",
    },
  });

  // --- Locations ---
  const locationNames = ["Muscat", "Nizwa", "Sohar", "Salalah"];
  const locations = [];
  for (const name of locationNames) {
    const loc = await prisma.location.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    locations.push(loc);
  }

  // --- Rooms ---
  const roomConfigs: Record<string, string[]> = {
    Muscat: ["101", "102", "103", "104"],
    Nizwa: ["201", "202", "203"],
    Sohar: ["301", "302"],
    Salalah: ["401", "402", "403"],
  };

  const rooms = [];
  for (const loc of locations) {
    const numbers = roomConfigs[loc.name] ?? [];
    for (const roomNumber of numbers) {
      const room = await prisma.room.upsert({
        where: {
          locationId_roomNumber: { locationId: loc.id, roomNumber },
        },
        update: {},
        create: {
          roomNumber,
          locationId: loc.id,
          dailyPrice: 10 + Math.floor(Math.random() * 15),
          weeklyPrice: 60 + Math.floor(Math.random() * 60),
          monthlyPrice: 200 + Math.floor(Math.random() * 150),
          description: `Comfortable room ${roomNumber} in ${loc.name}`,
          status: "AVAILABLE",
        },
      });
      rooms.push(room);
    }
  }

  // --- Customers ---
  const customerData = [
    { name: "Ahmed Al-Balushi", phone: "+96891000001", nationalId: "1234567" },
    { name: "Fatima Al-Habsi", phone: "+96891000002", nationalId: "2345678" },
    { name: "Salim Al-Riyami", phone: "+96891000003", nationalId: "3456789" },
    { name: "Mariam Al-Saadi", phone: "+96891000004" },
    { name: "Khalid Al-Hinai", phone: "+96891000005", nationalId: "5678901" },
  ];

  const customers = [];
  for (const c of customerData) {
    const existing = await prisma.customer.findFirst({ where: { phone: c.phone } });
    const customer =
      existing ??
      (await prisma.customer.create({
        data: { ...c, notes: "Returning customer" },
      }));
    customers.push(customer);
  }

  // --- Bookings (spread over the last few months) ---
  const existingBookings = await prisma.booking.count();
  if (existingBookings === 0) {
    let counter = 0;
    const types: ("DAILY" | "WEEKLY" | "MONTHLY")[] = ["DAILY", "WEEKLY", "MONTHLY"];

    for (let i = 0; i < 24; i++) {
      const room = rooms[i % rooms.length];
      const customer = customers[i % customers.length];
      const type = types[i % types.length];
      const start = daysAgo(90 - i * 3);
      const length = type === "DAILY" ? 2 : type === "WEEKLY" ? 7 : 30;
      const end = addDays(start, length);

      const unitPrice =
        type === "DAILY"
          ? room.dailyPrice * 2
          : type === "WEEKLY"
            ? room.weeklyPrice
            : room.monthlyPrice;
      const total = +unitPrice.toFixed(3);

      const isRecent = i >= 22; // keep the last couple active
      const paymentStatus = i % 4 === 0 ? "PARTIALLY_PAID" : "PAID";
      const paidAmount =
        paymentStatus === "PAID" ? total : +(total * 0.5).toFixed(3);

      counter++;
      const booking = await prisma.booking.create({
        data: {
          bookingNumber: `BK-SEED${String(counter).padStart(4, "0")}`,
          customerId: customer.id,
          roomId: room.id,
          bookingType: type,
          startDate: start,
          endDate: end,
          totalAmount: total,
          paymentMethod: i % 2 === 0 ? "CASH" : "CARD",
          paymentStatus,
          bookingStatus: isRecent ? "ACTIVE" : "COMPLETED",
          notes: "",
          createdAt: start,
        },
      });

      await prisma.payment.create({
        data: {
          bookingId: booking.id,
          amount: paidAmount,
          paymentMethod: booking.paymentMethod,
          paymentStatus,
          paymentDate: start,
        },
      });

      if (isRecent) {
        await prisma.room.update({
          where: { id: room.id },
          data: { status: "BOOKED" },
        });
      }
    }
  }

  // --- Expenses ---
  const existingExpenses = await prisma.expense.count();
  if (existingExpenses === 0) {
    const categories = [
      "ELECTRICITY",
      "WATER",
      "INTERNET",
      "MAINTENANCE",
      "CLEANING",
      "SALARIES",
      "SUPPLIES",
    ] as const;

    for (let i = 0; i < 18; i++) {
      const loc = locations[i % locations.length];
      await prisma.expense.create({
        data: {
          title: `${categories[i % categories.length]} bill`,
          category: categories[i % categories.length],
          amount: 20 + Math.floor(Math.random() * 180),
          expenseDate: daysAgo(80 - i * 4),
          locationId: loc.id,
          notes: "",
        },
      });
    }
  }

  console.log("Seed complete.");
  console.log("Admin login:    admin@rental.com / admin123");
  console.log("Employee login: employee@rental.com / employee123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
