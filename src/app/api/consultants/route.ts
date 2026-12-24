import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { FREE_CALL_SLUG } from "@/lib/site";
import { badRequest, handleApi, notFound } from "@/server/http";
import { orderBookingConsultants } from "@/lib/booking-consultants";
import { getTeamMemberBySlug } from "@/lib/team-data";
import { canonicalTeamSlug } from "@/lib/team-slug";

// Public consultant directory for the booking flow. Given a service slug,
// returns the APPROVED, active consultants who offer that service, with the
// public-safe fields the wizard needs to render a chooser. No client data is
// exposed here — this is practitioner information only.

export const GET = handleApi(async (request: Request) => {
  const { searchParams } = new URL(request.url);
  const serviceSlug = searchParams.get("service");
  if (!serviceSlug) throw badRequest("A service slug is required");

  const service = await prisma.service.findUnique({
    where: { slug: serviceSlug },
    select: { id: true, name: true, slug: true, isActive: true },
  });
  if (!service || !service.isActive) throw notFound("Service not found");

  const consultantRows = await prisma.therapist.findMany({
      where: {
        status: "APPROVED",
        isActive: true,
        services: { some: { id: service.id } },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        photo: true,
        bio: true,
        feeMinor: true,
        serviceRates: {
          where: { serviceId: service.id },
          select: { feeMinor: true },
        },
      },
      orderBy: { name: "asc" },
    });
  const consultants = orderBookingConsultants(
    consultantRows.map(({ serviceRates, ...consultant }) => {
      const profile = getTeamMemberBySlug(canonicalTeamSlug(consultant.slug));
      return {
        ...consultant,
        feeMinor: service.slug === FREE_CALL_SLUG ? 0 : serviceRates[0]?.feeMinor ?? consultant.feeMinor,
        summary: profile?.summary,
        intro: profile?.intro ?? [],
        languages: profile?.languages ?? [],
        specialisations: profile?.specialisations ?? [],
      };
    }),
  );

  return NextResponse.json({
    service: { name: service.name, slug: service.slug },
    consultants,
  });
});
