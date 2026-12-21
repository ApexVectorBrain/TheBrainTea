import { Resend } from "resend";
import { isOnlineOnlyConsultant } from "@/lib/booking-consultants";
import { prisma } from "@/lib/db";
import {
  ensureBookingMeeting,
} from "./googleCalendarService";

const ADMIN_EMAIL = "admin@thebraintea.co.in";
const TIME_ZONE = "Asia/Kolkata";

type NotificationType =
  | "BOOKING_DETAILS_CLIENT"
  | "BOOKING_DETAILS_CONSULTANT"
  | "PAYMENT_APPROVED_CLIENT"
  | "PAYMENT_APPROVED_CONSULTANT"
  | "PAYMENT_DETAILS_ADMIN"
  | "REMINDER_CONSULTANT"
  | string;

type BookingEmail = Awaited<ReturnType<typeof getBooking>>;

function configured() {
  return Boolean(
      process.env.RESEND_API_KEY &&
      process.env.RESEND_FROM_EMAIL,
  );
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!,
  );
}

function formatAmount(amountMinor: number, currency: string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatDateTime(dateTime: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: TIME_ZONE,
  }).format(dateTime);
}

function appointmentStatus(booking: NonNullable<BookingEmail>): "Approved" | "Pending" {
  return booking.paymentStatus === "PAID" ? "Approved" : "Pending";
}

async function getBooking(bookingId: string) {
  return prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      client: true,
      service: true,
      therapist: { include: { user: { select: { email: true } } } },
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
}

function appointmentHtml(booking: NonNullable<BookingEmail>, intro: string): string {
  const status = appointmentStatus(booking);
  const onlineOnly = isOnlineOnlyConsultant(booking.therapist.slug);
  const joinInstructions = onlineOnly
    ? "Join using this Google Meet link at the appointment time:"
    : "If you decide to meet online, join using this Google Meet link at the appointment time:";
  const missingLinkInstructions = onlineOnly
    ? "Contact the clinic if you need joining details."
    : "<strong>Online option:</strong> A Google Meet link will be included once the appointment is approved. The consultant must first connect their Google Calendar in the consultant portal.";
  return `<p>${escapeHtml(intro)}</p>
    <h2>Appointment details</h2>
    <p><strong>Status:</strong> ${status}</p>
    <p><strong>Client:</strong> ${escapeHtml(booking.client.name)}<br />
    <strong>Consultant:</strong> ${escapeHtml(booking.therapist.name)}${onlineOnly ? " (Online only)" : ""}<br />
    <strong>Service:</strong> ${escapeHtml(booking.service.name)}<br />
    <strong>When:</strong> ${formatDateTime(booking.dateTime)} (${TIME_ZONE})<br />
    <strong>Duration:</strong> ${booking.durationMinutes} minutes</p>
    ${booking.meetingUrl
      ? `<p>${joinInstructions}<br />
    <a href="${escapeHtml(booking.meetingUrl)}">${escapeHtml(booking.meetingUrl)}</a></p>`
      : `<p>${missingLinkInstructions}</p>`}
    <p>The Brain Tea</p>`;
}

async function sendOnce(
  bookingId: string,
  type: NotificationType,
  recipient: string,
  subject: string,
  html: string,
  idempotencyKey?: string,
): Promise<boolean> {
  if (!configured()) {
    console.warn("email-notifications: Resend configuration is incomplete; skipping email");
    return false;
  }
  try {
    await prisma.emailNotification.create({ data: { bookingId, type, recipient } });
  } catch (error: unknown) {
    // P2002 means this exact notification has already been sent or claimed.
    if ((error as { code?: string }).code === "P2002") return false;
    throw error;
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const response = await resend.emails.send(
      { from: process.env.RESEND_FROM_EMAIL!, to: recipient, subject, html },
      idempotencyKey ? { idempotencyKey } : undefined,
    );
    if (response.error) throw new Error(response.error.message);
    if (response.data?.id) {
      await prisma.emailNotification.update({
        where: { bookingId_type: { bookingId, type } },
        data: { resendEmailId: response.data.id },
      });
    }
    return true;
  } catch (error) {
    // Remove the claim so the next webhook/cron retry can deliver the email.
    await prisma.emailNotification.delete({ where: { bookingId_type: { bookingId, type } } }).catch(() => undefined);
    console.error(`email-notifications: failed to send ${type} for booking ${bookingId}`, error);
    return false;
  }
}

async function sendAppointmentPair(
  booking: NonNullable<BookingEmail>,
  types: readonly [NotificationType, NotificationType],
  subject: string,
  intro: string,
) {
  const html = appointmentHtml(booking, intro);
  const recipients: Array<[NotificationType, string]> = [[types[0], booking.client.email]];
  if (booking.therapist.user?.email) recipients.push([types[1], booking.therapist.user.email]);
  await Promise.all(recipients.map(([type, email]) => sendOnce(booking.id, type, email, subject, html)));
}

export async function notifyBookingCreated(bookingId: string) {
  const booking = await getBooking(bookingId);
  if (!booking) return;
  await sendAppointmentPair(
    booking,
    ["BOOKING_DETAILS_CLIENT", "BOOKING_DETAILS_CONSULTANT"],
    `Booking ${appointmentStatus(booking).toLowerCase()}: ${booking.service.name}`,
    "Your consultation has been booked. We will update you when payment is recorded.",
  );
}

export async function notifyBookingRescheduled(bookingId: string) {
  const booking = await getBooking(bookingId);
  if (!booking) return;
  // The timestamp forms an event key, so every distinct reschedule gets its
  // own notification while retries of the same action remain idempotent.
  const eventKey = booking.updatedAt.getTime();
  await sendAppointmentPair(
    booking,
    [`RESCHEDULED_CLIENT_${eventKey}`, `RESCHEDULED_CONSULTANT_${eventKey}`],
    `Appointment rescheduled: ${booking.service.name}`,
    "Your appointment time has been updated. Please use the details below.",
  );
}

export async function notifyBookingCancelled(bookingId: string) {
  const booking = await getBooking(bookingId);
  if (!booking) return;
  const eventKey = booking.updatedAt.getTime();
  await sendAppointmentPair(
    booking,
    [`CANCELLED_CLIENT_${eventKey}`, `CANCELLED_CONSULTANT_${eventKey}`],
    `Appointment cancelled: ${booking.service.name}`,
    "This appointment has been cancelled. Please do not attend at the scheduled time.",
  );
}

export async function notifyPaymentApproved(bookingId: string) {
  // Session details are only sent after staff has recorded payment, so a
  // no-contact public request never creates or exposes a meeting link.
  try {
    await ensureBookingMeeting(bookingId);
  } catch (error) {
    console.error("Unable to create Google Meet link after payment", bookingId, error);
  }
  const booking = await getBooking(bookingId);
  if (!booking || booking.paymentStatus !== "PAID") return;
  await sendAppointmentPair(
    booking,
    ["PAYMENT_APPROVED_CLIENT", "PAYMENT_APPROVED_CONSULTANT"],
    `Appointment approved: ${booking.service.name}`,
    "Payment has been received and this appointment is approved.",
  );
  const payment = booking.payments[0];
  const paymentDetails = `<h2>Payment received</h2>
    <p><strong>Client:</strong> ${escapeHtml(booking.client.name)} (${escapeHtml(booking.client.email)})<br />
    <strong>Consultant:</strong> ${escapeHtml(booking.therapist.name)}<br />
    <strong>Service:</strong> ${escapeHtml(booking.service.name)}<br />
    <strong>Appointment:</strong> ${formatDateTime(booking.dateTime)} (${TIME_ZONE})<br />
    <strong>Amount:</strong> ${formatAmount(booking.amountMinor - booking.discountMinor, booking.currency)}<br />
    <strong>Invoice:</strong> ${escapeHtml(booking.invoiceNumber ?? "Pending")}</p>
    <p><strong>Provider:</strong> ${escapeHtml(payment?.provider ?? "Not recorded")}<br />
    <strong>Reference:</strong> ${escapeHtml(payment?.providerRef ?? payment?.providerPaymentId ?? "Not recorded")}</p>`;
  await sendOnce(booking.id, "PAYMENT_DETAILS_ADMIN", ADMIN_EMAIL, `Payment received: ${booking.client.name}`, paymentDetails);
}

/** Notify a staff-authorised complimentary appointment without recording a payment. */
export async function notifyFeeWaivedBookingApproved(bookingId: string) {
  try {
    await ensureBookingMeeting(bookingId);
  } catch (error) {
    console.error("Unable to create Google Meet link for fee-waived appointment", bookingId, error);
  }
  const booking = await getBooking(bookingId);
  if (!booking || booking.amountMinor !== 0 || booking.paymentStatus !== "PAID") return;
  await sendAppointmentPair(
    booking,
    ["FEE_WAIVED_CLIENT", "FEE_WAIVED_CONSULTANT"],
    `Appointment approved: ${booking.service.name}`,
    "This fee-waived appointment is approved.",
  );
}

/** Notify both parties when a reconnect recovery adds a previously missing link. */
export async function notifyMeetingLinkRecovered(bookingId: string) {
  const booking = await getBooking(bookingId);
  if (!booking?.meetingUrl) return;
  await sendAppointmentPair(
    booking,
    ["MEETING_LINK_RECOVERED_CLIENT", "MEETING_LINK_RECOVERED_CONSULTANT"],
    `Google Meet link added: ${booking.service.name}`,
    "Google Calendar has been reconnected and the missing Google Meet link is now available for this appointment.",
  );
}

const REMINDER_SCHEDULE = [
  {
    type: "REMINDER_CLIENT_24H",
    recipient: "client",
    minutesBefore: 24 * 60,
    intro: "This is a reminder that your consultation is about 24 hours away.",
  },
  {
    type: "REMINDER_CONSULTANT",
    recipient: "consultant",
    minutesBefore: 60,
    intro: "This is a reminder that your consultation is coming up within the next hour.",
  },
  {
    type: "REMINDER_CLIENT_1H",
    recipient: "client",
    minutesBefore: 60,
    intro: "This is a reminder that your consultation starts in about one hour.",
  },
] as const;

export async function sendUpcomingReminders(now = new Date()) {
  const minute = 60_000;
  // The five-minute job can run late or retry. Overlapping windows allow a
  // second attempt while the email journal prevents duplicate delivery.
  const windows = REMINDER_SCHEDULE.map((reminder) => ({
    ...reminder,
    dateTime: {
      gt: new Date(now.getTime() + (reminder.minutesBefore - 10) * minute),
      lte: new Date(now.getTime() + reminder.minutesBefore * minute),
    },
  }));
  const bookings = await prisma.booking.findMany({
    where: {
      status: "CONFIRMED",
      OR: windows.map(({ dateTime }) => ({ dateTime })),
    },
    select: { id: true },
  });
  let sent = 0;
  for (const { id } of bookings) {
    const booking = await getBooking(id);
    // Recheck the current appointment in case it changed after the scan.
    if (booking?.status !== "CONFIRMED") continue;
    const due = windows.filter(({ dateTime }) =>
      booking.dateTime > dateTime.gt && booking.dateTime <= dateTime.lte,
    );
    for (const reminder of due) {
      const toClient = reminder.recipient === "client";
      const recipient = toClient ? booking.client.email : booking.therapist.user?.email;
      if (!recipient) continue;

      // Rescheduling gives the client reminders for the new appointment time.
      // Keep the existing consultant key so already-sent reminders stay claimed.
      const type = toClient ? `${reminder.type}_${booking.dateTime.getTime()}` : reminder.type;
      const delivered = await sendOnce(
        booking.id,
        type,
        recipient,
        `Reminder: ${booking.service.name} appointment`,
        appointmentHtml(booking, reminder.intro),
        `appointment-reminder:${booking.id}:${type}`,
      );
      if (delivered) sent += 1;
    }
  }
  return { candidates: bookings.length, sent };
}
