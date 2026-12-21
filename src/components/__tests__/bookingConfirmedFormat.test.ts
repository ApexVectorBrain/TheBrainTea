import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));

vi.mock("@/lib/db", () => ({ prisma: { booking: { findUnique } } }));
vi.mock("@/components/BookingConversion", () => ({ default: () => null }));

const { default: BookingConfirmedPage } = await import(
  "../../app/booking-confirmed/page.js"
);

async function renderConfirmation(therapistSlug: string, serviceSlug: string) {
  findUnique.mockResolvedValueOnce({
    id: "booking-1",
    status: "CONFIRMED",
    paymentStatus: "PAID",
    amountMinor: serviceSlug === "free-15-minute-call" ? 0 : 150000,
    dateTime: new Date("2027-01-04T04:30:00Z"),
    client: { email: "client@example.test" },
    therapist: {
      slug: therapistSlug,
      name: therapistSlug === "krutika-a-sonigra" ? "Krutika A. Sonigra" : "Another Consultant",
    },
    service: { slug: serviceSlug, name: "Booked service" },
  });

  const element = await BookingConfirmedPage({
    searchParams: Promise.resolve({ id: "booking-1" }),
  });
  return renderToStaticMarkup(element);
}

describe("booking confirmation format", () => {
  it.each(["free-15-minute-call", "individual-counselling"])(
    "gives Krutika's clients online joining instructions for %s",
    async (serviceSlug) => {
      const html = await renderConfirmation("krutika-a-sonigra", serviceSlug);
      expect(html).toMatch(/Krutika A\. Sonigra(?:<!-- -->)? \(Online only\)/);
      expect(html).toContain("Google Meet link");
      expect(html).not.toContain("Please arrive 10 minutes");
    },
  );

  it("keeps the existing instructions for another consultant's session", async () => {
    const html = await renderConfirmation("another-consultant", "individual-counselling");
    expect(html).not.toContain("Online only");
    expect(html).toContain("Please arrive 10 minutes");
  });
});
