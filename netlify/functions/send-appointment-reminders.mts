import type { Config } from "@netlify/functions";

export default async function handler() {
  const base = process.env.APP_BASE_URL;
  const secret = process.env.CRON_SECRET;
  if (!base || !secret) return;
  const response = await fetch(`${base}/api/cron/send-appointment-reminders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!response.ok) console.error(`send-appointment-reminders: HTTP ${response.status}`);
}

// Check the client and consultant reminder windows every five minutes.
// The database journal deduplicates each reminder.
export const config: Config = { schedule: "*/5 * * * *" };
