import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import BookingConversion from "@/components/BookingConversion";
import { isOnlineOnlyConsultant } from "@/lib/booking-consultants";
import { CONTACT_PHONE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function BookingConfirmedPage({ searchParams }) {
  const sParams = await searchParams;
  const bookingId = sParams.id;

  if (!bookingId) {
    notFound();
  }

  // Fetch complete booking details
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      therapist: true,
      service: true,
      client: true,
    },
  });

  if (!booking) {
    notFound();
  }

  if (["CANCELLED", "REFUND_PENDING", "REFUNDED"].includes(booking.status)) {
    redirect(`/booking/payment-status?bookingId=${booking.id}`);
  }

  const isFreeCall = booking.service.slug === "free-15-minute-call";
  const onlineOnly = isOnlineOnlyConsultant(booking.therapist.slug);
  const isConfirmed = booking.status === "CONFIRMED" && booking.paymentStatus === "PAID";
  const formattedDate = new Date(booking.dateTime).toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Kolkata",
  });

  const formattedTime = new Date(booking.dateTime).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
  const practitionerName = booking.therapist.name.replace(
    /^Dr\.\s+(?=Madhumati Dhumak$)/,
    "",
  );

  return (
    <main className="flex-grow w-full max-w-4xl mx-auto px-6 md:px-12 py-28 text-center">
      {booking.status === "CONFIRMED" && booking.paymentStatus === "PAID" && <BookingConversion id={booking.id} amount={booking.amountMinor} isFree={isFreeCall} />}
      <div className="glass-card rounded-2xl p-8 md:p-12 border border-mist/30 shadow-warm-soft max-w-2xl mx-auto flex flex-col items-center">
        {/* Checkmark Icon */}
        <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-6 border border-emerald-100">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
            stroke="currentColor"
            className="w-8 h-8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 12.75l6 6 9-13.5"
            />
          </svg>
        </div>

        <span className="font-dmsans text-xs font-bold tracking-widest text-terracotta uppercase block mb-2">
          {isFreeCall ? "Free Call Scheduled" : isConfirmed ? "Booking Confirmed" : "Session Request Sent"}
        </span>
        <h1 className="font-cormorant text-4xl font-semibold text-charcoal mb-4">
          {isFreeCall ? "Your call is booked" : isConfirmed ? "Your appointment is confirmed" : "Contact Admin to Confirm"}
        </h1>
        <p className="font-dmsans text-sm text-sage mb-8 max-w-md">
          Your request has been saved for{" "}
          <strong>{booking.client.email}</strong>. {isFreeCall ? "Your free call is scheduled." : isConfirmed ? "Your appointment is confirmed." : "Please contact the clinic to arrange payment."}
        </p>

        {/* Details Table */}
        <div className="w-full bg-warm-white/50 rounded-xl border border-mist/20 p-6 flex flex-col gap-4 text-left mb-8 font-dmsans text-sm">
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-4 items-center border-b border-mist/10 pb-3">
            <span className="text-xs font-bold uppercase text-sage">
              Receipt Number
            </span>
            <span className="font-mono text-charcoal font-semibold text-right break-words">
              {booking.invoiceNumber ||
                `REC-${booking.id.slice(0, 8).toUpperCase()}`}
            </span>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-4 items-center border-b border-mist/10 pb-3">
            <span className="text-xs font-bold uppercase text-sage">
              Practitioner
            </span>
            <span className="text-charcoal font-semibold text-right break-words">
              {practitionerName}{onlineOnly && " (Online only)"}
            </span>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-4 items-center border-b border-mist/10 pb-3">
            <span className="text-xs font-bold uppercase text-sage">
              Service
            </span>
            <span className="text-charcoal font-semibold text-right break-words">
              {booking.service.name}
            </span>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-4 items-center border-b border-mist/10 pb-3">
            <span className="text-xs font-bold uppercase text-sage">
              Date & Time
            </span>
            <span className="text-charcoal font-semibold text-right break-words">
              {formattedDate} at {formattedTime}
            </span>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-4 items-center border-b border-mist/10 pb-3">
            <span className="text-xs font-bold uppercase text-sage">
              Amount
            </span>
            <span className="text-charcoal font-semibold text-right break-words">
              ₹{(booking.amountMinor / 100).toLocaleString("en-IN")}
            </span>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-4 items-center">
            <span className="text-xs font-bold uppercase text-sage">
              Payment Status
            </span>
            <span
              className={`justify-self-end px-3 py-1 rounded text-right text-xs font-semibold ${
                booking.paymentStatus === "PAID"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-100"
                  : "bg-mist/20 text-sage"
              }`}
            >
              {booking.paymentStatus === "PAID"
                ? isFreeCall ? "Free and confirmed" : "Paid and confirmed"
                : "Awaiting admin confirmation"}
            </span>
          </div>
        </div>

        {/* Guidelines */}
        <div className="text-left font-dmsans text-xs text-sage leading-relaxed border-t border-mist/20 pt-6 w-full">
          <h4 className="font-bold text-charcoal mb-2">
            {isFreeCall ? "Before your discovery call" : "Important session guidelines"}
          </h4>
          <ul className="list-disc pl-5 space-y-1">
            {booking.paymentStatus !== "PAID" && (
              <li>
                Contact the Admin at{" "}
                <strong className="text-charcoal">{CONTACT_PHONE}</strong>{" "}
                to arrange payment. The time is reserved only after Admin or
                Reception records that payment.
              </li>
            )}
            {onlineOnly ? (
              <li>
                Join at your scheduled time using the Google Meet link from the
                clinic. If you need joining details, contact us at {CONTACT_PHONE}.
              </li>
            ) : isFreeCall ? (
              <li>If you haven&apos;t received a meeting link, contact the clinic before your call.</li>
            ) : (
              <li>Please arrive 10 minutes before your scheduled time.</li>
            )}
            <li>
              To cancel without penalty, please contact support at least{" "}
              <strong>48 hours</strong> in advance. To reschedule without
              penalty, please contact support at least <strong>24 hours</strong>{" "}
              in advance.
            </li>
            <li>
              For confirmed bookings, email reminders are sent around 24 hours
              and one hour before the start time.
            </li>
          </ul>
        </div>

        <div className="flex gap-4 mt-8">
          <Link
            href="/"
            className="border border-forest/30 text-forest hover:bg-forest hover:text-warm-white px-6 py-3 rounded-full font-dmsans text-xs font-bold tracking-widest uppercase transition-colors"
          >
            Back to Home
          </Link>
          <Link
            href="/contact"
            className="bg-forest hover:bg-terracotta text-warm-white px-6 py-3 rounded-full font-dmsans text-xs font-bold tracking-widest uppercase transition-colors"
          >
            Inquire Support
          </Link>
        </div>
      </div>
    </main>
  );
}
