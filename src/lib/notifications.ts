import { formatDate, label } from "@/lib/utils";

type BookingNotificationInput = {
  customerName: string;
  customerPhone: string;
  locationName: string;
  roomNumber: string;
  bookingType: string;
  startDate: Date;
  endDate: Date;
};

export function buildBookingMessage(b: BookingNotificationInput): string {
  return [
    `عزيزي/عزيزتي ${b.customerName}،`,
    "",
    "تم تأكيد حجزك.",
    "",
    `الموقع: ${b.locationName}`,
    `رقم الغرفة: ${b.roomNumber}`,
    `نوع الحجز: ${label(b.bookingType)}`,
    `تاريخ الدخول: ${formatDate(b.startDate)}`,
    `تاريخ المغادرة: ${formatDate(b.endDate)}`,
    "",
    "شكراً لك.",
  ].join("\n");
}

/**
 * Sends a booking confirmation via Twilio SMS (or WhatsApp if the
 * Twilio number is a whatsapp: address). Falls back to logging when
 * Twilio credentials are not configured, so the app works out of the box.
 */
export async function sendBookingConfirmation(
  b: BookingNotificationInput
): Promise<{ sent: boolean; reason?: string }> {
  const message = buildBookingMessage(b);

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;

  if (!sid || !token || !from) {
    console.info("[notification] Twilio not configured. Message preview:\n" + message);
    return { sent: false, reason: "Twilio not configured" };
  }

  try {
    const isWhatsapp = from.startsWith("whatsapp:");
    const to = isWhatsapp ? `whatsapp:${b.customerPhone}` : b.customerPhone;

    const body = new URLSearchParams({ To: to, From: from, Body: message });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization:
            "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      }
    );

    if (!res.ok) {
      const text = await res.text();
      console.error("[notification] Twilio error:", text);
      return { sent: false, reason: "Twilio request failed" };
    }
    return { sent: true };
  } catch (e) {
    console.error("[notification] send failed", e);
    return { sent: false, reason: "Send failed" };
  }
}
