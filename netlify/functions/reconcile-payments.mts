import type { Config, Context } from "@netlify/functions";

// Scheduled trigger for the payment reconciliation sweep. Netlify scheduled
// functions can't invoke Next.js route handlers directly, so this pings the
// app's cron endpoint with the shared secret.

export default async function handler(_request: Request, context: Context) {
  // Use the primary domain so an alias redirect cannot drop Authorization.
  const base = context.site.url || process.env.APP_BASE_URL;
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) {
    console.error(
      "reconcile-payments: APP_BASE_URL / CRON_SECRET not configured; skipping",
    );
    return;
  }
  const res = await fetch(new URL("/api/cron/reconcile-payments", base), {
    method: "POST",
    redirect: "error",
    headers: { Authorization: `Bearer ${secret}` },
  });
  const body = await res.text();
  if (!res.ok) {
    console.error(`reconcile-payments: HTTP ${res.status} — ${body}`);
    return;
  }
  console.log(`reconcile-payments: ${body}`);
}

export const config: Config = {
  schedule: "*/10 * * * *",
};
