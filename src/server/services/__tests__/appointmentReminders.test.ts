import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendUpcomingReminders } from "../emailNotificationService";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  findUnique: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  send: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    booking: { findMany: mocks.findMany, findUnique: mocks.findUnique },
    emailNotification: { create: mocks.create, update: mocks.update, delete: mocks.delete },
  },
}));
vi.mock("../googleCalendarService", () => ({ ensureBookingMeeting: vi.fn() }));
vi.mock("resend", () => ({ Resend: class { emails = { send: mocks.send }; } }));

const minute = 60_000;
const start = new Date("2026-12-11T08:30:00Z");
const client = "client@example.invalid";
const consultant = "consultant@example.invalid";

function minutesBefore(minutes: number, date = start) {
  return new Date(date.getTime() - minutes * minute);
}

function confirmedBooking(dateTime = start) {
  return {
    id: "booking-1",
    dateTime,
    status: "CONFIRMED",
    paymentStatus: "PAID",
    client: { name: "Example Client", email: client },
    therapist: { name: "Example Consultant", user: { email: consultant } },
    service: { name: "Consultation" },
    durationMinutes: 50,
    meetingUrl: null,
  };
}

describe("appointment email reminders", () => {
  let booking: ReturnType<typeof confirmedBooking>;
  let journal: Set<string>;

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("RESEND_API_KEY", "test-key");
    vi.stubEnv("RESEND_FROM_EMAIL", "clinic@example.invalid");
    booking = confirmedBooking();
    journal = new Set();

    mocks.findMany.mockImplementation(async ({ where }) =>
      booking.status === where.status &&
      where.OR.some(({ dateTime }) => booking.dateTime > dateTime.gt && booking.dateTime <= dateTime.lte)
        ? [{ id: booking.id }]
        : [],
    );
    mocks.findUnique.mockImplementation(async () => booking);
    mocks.create.mockImplementation(async ({ data }) => {
      if (journal.has(data.type)) throw Object.assign(new Error("Already claimed"), { code: "P2002" });
      journal.add(data.type);
    });
    mocks.delete.mockImplementation(async ({ where }) => journal.delete(where.bookingId_type.type));
    mocks.send.mockResolvedValue({ data: { id: "email-1" } });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sends the one-hour reminder to both recipients and only clients get the day-before reminder", async () => {
    for (const minutes of [1445, 1440, 1435]) {
      await sendUpcomingReminders(minutesBefore(minutes));
    }
    expect(mocks.send.mock.calls.map(([mail]) => mail.to)).toEqual([client]);
    expect(await sendUpcomingReminders(minutesBefore(60))).toEqual({ candidates: 1, sent: 2 });
    for (const minutes of [55, 31, 30, 25, 0]) {
      await sendUpcomingReminders(minutesBefore(minutes));
    }
    expect(mocks.send.mock.calls.map(([mail]) => mail.to)).toEqual([client, consultant, client]);
    expect(mocks.send.mock.calls[0][0].html).toContain("about 24 hours away");
    expect(mocks.send.mock.calls[2][0].html).toContain("about one hour");
  });

  it("skips appointments that are no longer confirmed or were moved out of the window", async () => {
    mocks.findUnique.mockResolvedValueOnce({ ...booking, status: "CANCELLED" });
    await sendUpcomingReminders(minutesBefore(60));
    mocks.findUnique.mockResolvedValueOnce(confirmedBooking(new Date(start.getTime() + 60 * minute)));
    await sendUpcomingReminders(minutesBefore(60));
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("allows a fresh client reminder after rescheduling", async () => {
    await sendUpcomingReminders(minutesBefore(1440));
    const movedStart = new Date(start.getTime() + 24 * 60 * minute);
    booking = confirmedBooking(movedStart);
    await sendUpcomingReminders(minutesBefore(1440, movedStart));
    expect(mocks.send).toHaveBeenCalledTimes(2);
    expect(mocks.send.mock.calls[0][1]).not.toEqual(mocks.send.mock.calls[1][1]);
  });

  it("retries a failed send on the next poll using the same provider key", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let firstClientAttempt = true;
    mocks.send.mockImplementation(async ({ to }) => {
      if (to === client && firstClientAttempt) {
        firstClientAttempt = false;
        return { error: { message: "Temporary failure" } };
      }
      return { data: { id: "email-1" } };
    });
    expect(await sendUpcomingReminders(minutesBefore(60))).toEqual({ candidates: 1, sent: 1 });
    expect(await sendUpcomingReminders(minutesBefore(55))).toEqual({ candidates: 1, sent: 1 });
    const clientAttempts = mocks.send.mock.calls.filter(([mail]) => mail.to === client);
    expect(clientAttempts).toHaveLength(2);
    expect(clientAttempts[0][1]).toEqual(clientAttempts[1][1]);
  });
});
