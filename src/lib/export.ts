"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  formatStatementColumn,
  type MonthlyStatementCell,
  type MonthlyStatementEntry,
} from "@/lib/monthly-statement";

export type ExportTable = {
  title: string;
  headers: string[];
  rows: (string | number)[][];
};

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportToPdf(tables: ExportTable[], filename: string) {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text("Room Rental — Reports", 14, 16);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(new Date().toLocaleString(), 14, 22);

  let startY = 30;
  tables.forEach((t) => {
    doc.setFontSize(12);
    doc.setTextColor(30);
    doc.text(t.title, 14, startY);
    autoTable(doc, {
      head: [t.headers],
      body: t.rows.map((r) => r.map((c) => String(c))),
      startY: startY + 3,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [37, 99, 235] },
      margin: { left: 14, right: 14 },
    });
    // @ts-expect-error lastAutoTable is added by the plugin at runtime
    startY = (doc.lastAutoTable?.finalY ?? startY + 20) + 12;
    if (startY > 260) {
      doc.addPage();
      startY = 20;
    }
  });

  doc.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}

export async function exportMonthlyStatementExcel(
  data: {
    monthLabel: string;
    locationName: string | null;
    rooms: {
      id: string;
      label: string;
      monthTotal: number;
    }[];
    days: {
      dateLabel: string;
      dayName: string;
      rooms: Record<string, MonthlyStatementCell>;
      dailyTotal: number;
      cardTotal: number;
      cashTotal: number;
    }[];
    grandTotal: number;
    totalCard: number;
    totalCash: number;
  },
  filename: string
) {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("الكشف الشهري");

  const headerFill = {
    type: "pattern" as const,
    pattern: "solid" as const,
    fgColor: { argb: "FFE2E8F0" },
  };

  // Row 1 — title
  const title = `الشهر: ${data.monthLabel}${data.locationName ? ` — ${data.locationName}` : ""}`;
  sheet.mergeCells(1, 1, 1, 2 + data.rooms.length * 4 + 3);
  sheet.getCell(1, 1).value = title;
  sheet.getCell(1, 1).font = { bold: true, size: 14 };

  // Row 2 — room headers (merged 4 cols each)
  sheet.getCell(2, 1).value = "التاريخ";
  sheet.getCell(2, 1).fill = headerFill;
  sheet.getCell(2, 1).font = { bold: true };
  let col = 2;
  for (const room of data.rooms) {
    sheet.mergeCells(2, col, 2, col + 3);
    sheet.getCell(2, col).value = room.label;
    sheet.getCell(2, col).alignment = { horizontal: "center" };
    sheet.getCell(2, col).fill = headerFill;
    sheet.getCell(2, col).font = { bold: true };
    col += 4;
  }
  const summaryStart = col;
  sheet.mergeCells(2, summaryStart, 2, summaryStart + 2);
  sheet.getCell(2, summaryStart).value = "الملخص اليومي";
  sheet.getCell(2, summaryStart).alignment = { horizontal: "center" };
  sheet.getCell(2, summaryStart).fill = headerFill;
  sheet.getCell(2, summaryStart).font = { bold: true };

  // Row 3 — sub-headers
  sheet.getCell(3, 1).value = "";
  sheet.getCell(3, 1).fill = headerFill;
  col = 2;
  for (const room of data.rooms) {
    const subs = ["تم الحجز", "الدفع", "المبلغ", "رقم الهاتف"];
    subs.forEach((label, i) => {
      const c = sheet.getCell(3, col + i);
      c.value = label;
      c.fill = headerFill;
      c.font = { bold: true };
      c.alignment = { horizontal: "center" };
    });
    col += 4;
  }
  ["الايام", "الدخل اليومي", "كاش العامل"].forEach((label, i) => {
    const c = sheet.getCell(3, summaryStart + i);
    c.value = label;
    c.fill = headerFill;
    c.font = { bold: true };
    c.alignment = { horizontal: "center" };
  });

  const paymentCellValue = (entries: MonthlyStatementEntry[]) =>
    formatStatementColumn(entries, "payment");

  // Data rows
  let rowNum = 4;
  for (const day of data.days) {
    sheet.getCell(rowNum, 1).value = day.dateLabel;
    col = 2;
    for (const room of data.rooms) {
      const cell = day.rooms[room.id];
      const entries = cell?.entries ?? [];
      sheet.getCell(rowNum, col).value = formatStatementColumn(entries, "booked");
      sheet.getCell(rowNum, col + 1).value = paymentCellValue(entries);
      sheet.getCell(rowNum, col + 2).value = formatStatementColumn(
        entries,
        "amount"
      );
      sheet.getCell(rowNum, col + 3).value = formatStatementColumn(
        entries,
        "phone"
      );
      [col, col + 1, col + 2, col + 3].forEach((c) => {
        sheet.getCell(rowNum, c).alignment = {
          horizontal: "center",
          vertical: "middle",
          wrapText: true,
        };
      });
      col += 4;
    }
    sheet.getCell(rowNum, summaryStart).value = day.dayName;
    sheet.getCell(rowNum, summaryStart + 1).value = day.dailyTotal || "";
    sheet.getCell(rowNum, summaryStart + 2).value = day.cashTotal || "";
    rowNum++;
  }

  // Totals row
  sheet.getCell(rowNum, 1).value = "الدخل الكلي";
  sheet.getCell(rowNum, 1).font = { bold: true };
  col = 2;
  for (const room of data.rooms) {
    sheet.getCell(rowNum, col + 2).value = room.monthTotal || "";
    sheet.getCell(rowNum, col + 2).font = { bold: true };
    col += 4;
  }
  sheet.getCell(rowNum, summaryStart + 1).value = data.grandTotal;
  sheet.getCell(rowNum, summaryStart + 2).value = data.totalCash;
  sheet.getRow(rowNum).font = { bold: true };

  sheet.views = [{ rightToLeft: true }];
  sheet.columns.forEach((column) => {
    column.width = 14;
  });
  sheet.getColumn(1).width = 12;

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`
  );
}

export async function exportToExcel(tables: ExportTable[], filename: string) {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();

  tables.forEach((t) => {
    const sheetName = t.title.slice(0, 28).replace(/[\\/?*[\]:]/g, "");
    const sheet = workbook.addWorksheet(sheetName || "Sheet");
    sheet.addRow(t.headers);
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2563EB" },
    };
    sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    t.rows.forEach((r) => sheet.addRow(r));
    sheet.columns.forEach((col) => {
      col.width = 22;
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`
  );
}
