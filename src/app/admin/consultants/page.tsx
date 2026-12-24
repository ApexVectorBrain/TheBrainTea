"use client";

import { useCallback, useEffect, useState } from "react";
import { formatINR, formatDate, formatDateTime, titleCase } from "@/lib/format";
import { FREE_CALL_SLUG } from "@/lib/site";
import { TEAM } from "@/lib/team-data";
import {
  ErrorNote,
  Field,
  inputClass,
  LoadingRow,
  Modal,
  Panel,
  StatusPill,
} from "@/components/admin/ui";
import { resolveWorkingWindow } from "@/server/domain/workingHours";

interface ConsultantRow {
  id: string;
  name: string;
  slug: string;
  email: string | null;
  status: string;
  feeMinor: number;
  commissionBps: number | null;
  effectiveCommissionBps: number;
  services: { id: string; name: string }[];
  totalBookings: number;
  earnedMinor: number;
  paidMinor: number;
  payableMinor: number;
  reservedMinor: number;
}

interface ConsultantDetail {
  consultant: {
    id: string;
    name: string;
    slug: string;
    bio: string;
    email: string | null;
    status: string;
    feeMinor: number;
    commissionBps: number | null;
    effectiveCommissionBps: number;
    availability: {
      id: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
    }[];
    services: {
      id: string;
      name: string;
      slug: string;
      feeMinor: number;
      hasCustomRate: boolean;
    }[];
  };
  allServices: { id: string; name: string; slug: string }[];
  balance: {
    earnedMinor: number;
    paidMinor: number;
    reservedMinor: number;
    payableMinor: number;
  };
  payouts: {
    id: string;
    amountMinor: number;
    status: string;
    reference: string | null;
    createdAt: string;
    paidAt: string | null;
  }[];
  recentBookings: {
    id: string;
    dateTime: string;
    status: string;
    amountMinor: number;
    client: { name: string };
    service: { name: string };
  }[];
  earningsEntries: {
    id: string;
    entryType: string;
    amountMinor: number;
    description: string;
    createdAt: string;
  }[];
  defaultCommissionBps: number;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface AvailabilityDraft {
  dayOfWeek: number;
  enabled: boolean;
  startTime: string;
  endTime: string;
}

function availabilityDrafts(
  rows: ConsultantDetail["consultant"]["availability"],
): AvailabilityDraft[] {
  return DAYS.map((_, dayOfWeek) => {
    const dayRows = rows.filter((row) => row.dayOfWeek === dayOfWeek);
    const first = dayRows[0];
    if (!first) {
      return {
        dayOfWeek,
        enabled: false,
        startTime: "11:00",
        endTime: "16:00",
      };
    }
    const window = resolveWorkingWindow(dayRows);
    return {
      dayOfWeek,
      enabled: true,
      startTime: window?.startTime ?? first.startTime,
      endTime: window?.endTime ?? first.endTime,
    };
  });
}

export default function AdminConsultantsPage() {
  const [rows, setRows] = useState<ConsultantRow[]>([]);
  const [defaultBps, setDefaultBps] = useState(3000);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [createNotice, setCreateNotice] = useState("");

  const fetchRows = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/consultants");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load consultants");
      setRows(data.consultants);
      setDefaultBps(data.defaultCommissionBps);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load consultants",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const run = async () => {
      await fetchRows();
    };
    run();
  }, [fetchRows]);

  return (
    <div className="space-y-6 animate-[fadeIn_0.5s_ease-out]">
      <div>
        <h1 className="mb-2 font-cormorant text-4xl font-semibold text-ocean-deep">
          Consultants
        </h1>
        <p className="font-dmsans text-sm text-ink-muted">
          Roster, approval status, commission terms and live earning balances.
          Default consultant share: <strong>{defaultBps / 100}%</strong>.
        </p>
      </div>

      <ErrorNote message={error} />

      <Panel title="Create consultant account" subtitle="Create a pending login for a public practitioner. Set their fee, services and schedule before approval.">
        <form className="max-w-lg space-y-4" onSubmit={async (event) => {
          event.preventDefault(); setError(""); setCreateNotice("");
          const member = TEAM.find((person) => person.slug === newSlug);
          if (!member) { setError("Choose a practitioner."); return; }
          setCreating(true);
          try {
            const response = await fetch("/api/admin/consultants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: member.name, slug: member.slug, bio: member.intro.join("\n\n"), photo: member.photo, feeRupees: 0, email: `${member.slug}@placeholder.invalid`, password: newPassword, mustSetEmail: true, status: "PENDING", serviceIds: [] }) });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not create the account.");
            setCreateNotice(`Account created. Temporary login: ${member.slug}@placeholder.invalid`);
            setNewPassword(""); setNewSlug(""); await fetchRows();
          } catch (err) { setError(err instanceof Error ? err.message : "Could not create the account."); }
          finally { setCreating(false); }
        }}>
          <label className="block text-sm font-semibold">Practitioner
            <select value={newSlug} onChange={(event) => setNewSlug(event.target.value)} required className={inputClass}>
              <option value="">Choose a practitioner</option>
              {TEAM.filter((person) => !rows.some((row) => row.slug === person.slug || (person.slug === "madhumati-dhumak" && row.slug === "dr-madhumati-dhumak"))).map((person) => <option key={person.slug} value={person.slug}>{person.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">Temporary password
            <input type="password" autoComplete="new-password" minLength={16} maxLength={100} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className={inputClass} />
          </label>
          <p className="text-sm text-ink-muted">The practitioner verifies their own email after signing in. Share the temporary password privately.</p>
          {createNotice && <p role="status" className="text-sm text-emerald-700">{createNotice}</p>}
          <button type="submit" disabled={creating || loading} className="rounded-full bg-ocean px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">{creating ? "Creating..." : "Create pending account"}</button>
        </form>
      </Panel>

      <Panel
        title="Practice Roster"
        subtitle="Balances are derived from the immutable financial ledger."
      >
        <button type="button" onClick={() => setShowArchived(!showArchived)}
          className="mb-4 rounded-full border border-ocean/20 px-4 py-2 text-xs font-semibold text-ocean-deep">
          {showArchived ? "Show current roster" : "Show archived (" + rows.filter((row) => row.status === "ARCHIVED").length + ")"}
        </button>
        {loading ? (
          <LoadingRow label="Loading consultants..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full font-dmsans text-sm">
              <thead>
                <tr className="border-b border-ocean/10 text-left text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                  <th className="px-3 py-3">Consultant</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Session fee</th>
                  <th className="px-3 py-3 text-right">Consultant share</th>
                  <th className="px-3 py-3 text-right">Bookings</th>
                  <th className="px-3 py-3 text-right">Earned</th>
                  <th className="px-3 py-3 text-right">Paid</th>
                  <th className="px-3 py-3 text-right">Payable</th>
                </tr>
              </thead>
              <tbody>
                {rows.filter((row) => (row.status === "ARCHIVED") === showArchived).map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setDetailId(row.id)}
                    className="cursor-pointer border-b border-ocean/5 transition-colors hover:bg-surface-sunken/60"
                  >
                    <td className="px-3 py-3.5">
                      <div className="font-semibold text-ocean-deep">
                        {row.name}
                      </div>
                      <div className="text-xs text-ink-muted">
                        {row.email || row.slug}
                      </div>
                      {row.services.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {row.services.map((s) => (
                            <span
                              key={s.id}
                              className="rounded-full bg-surface-sunken px-2 py-0.5 text-[10px] font-medium text-ocean-deep"
                            >
                              {s.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <StatusPill status={row.status} />
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums text-ink">
                      {formatINR(row.feeMinor)}
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums text-ink">
                      <button
                        type="button"
                        aria-label={`Edit commission for ${row.name}`}
                        className="min-h-11 rounded px-1 font-semibold text-ocean-deep underline underline-offset-2"
                        onClick={(event) => {
                          event.stopPropagation();
                          setDetailId(row.id);
                        }}
                      >
                        {row.effectiveCommissionBps / 100}% · Edit
                      </button>
                      <span className="block text-xs text-ink-muted">
                        {row.commissionBps === null ? "Default" : "Custom"}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums text-ink">
                      {row.totalBookings}
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums text-ink">
                      {formatINR(row.earnedMinor)}
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums text-ink">
                      {formatINR(row.paidMinor)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-ocean-deep">
                      {formatINR(row.payableMinor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {detailId && (
        <ConsultantDetailModal
          consultantId={detailId}
          onClose={() => setDetailId(null)}
          onChanged={fetchRows}
        />
      )}
    </div>
  );
}

function ConsultantDetailModal({
  consultantId,
  onClose,
  onChanged,
}: {
  consultantId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [detail, setDetail] = useState<ConsultantDetail | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [feeRupees, setFeeRupees] = useState("");
  const [commissionPct, setCommissionPct] = useState("");
  const [commissionNotice, setCommissionNotice] = useState("");
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [servicePrices, setServicePrices] = useState<Record<string, string>>({});
  const [availability, setAvailability] = useState<AvailabilityDraft[]>([]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/consultants/${consultantId}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to load consultant");
      return;
    }
    setDetail(data);
    setFeeRupees(String(data.consultant.feeMinor / 100));
    setCommissionPct(
      data.consultant.commissionBps !== null
        ? String(data.consultant.commissionBps / 100)
        : "",
    );
    setServiceIds(
      (data.consultant.services ?? []).map((s: { id: string }) => s.id),
    );
    setServicePrices(
      Object.fromEntries(
        (data.consultant.services ?? []).map((s: { id: string; feeMinor: number }) => [
          s.id,
          String(s.feeMinor / 100),
        ]),
      ),
    );
    setAvailability(availabilityDrafts(data.consultant.availability ?? []));
  }, [consultantId]);

  useEffect(() => {
    const run = async () => {
      await load();
    };
    run();
  }, [load]);

  const patch = async (body: Record<string, unknown>) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/consultants/${consultantId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      await load();
      onChanged();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveCommission = async (commissionBps: number | null) => {
    setCommissionNotice("");
    if (await patch({ commissionBps })) {
      setCommissionNotice(commissionBps === null ? "Default share restored." : "Consultant share saved.");
    }
  };

  const c = detail?.consultant;
  const paidServices = c?.services.filter((service) => service.slug !== FREE_CALL_SLUG) ?? [];

  return (
    <Modal title="Consultant Profile" onClose={onClose} wide>
      {!c || !detail ? (
        <LoadingRow />
      ) : (
        <div className="space-y-6 font-dmsans">
          <ErrorNote message={error} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-cormorant text-2xl font-semibold text-ocean-deep">
                {c.name}
              </div>
              <div className="text-xs text-ink-muted">{c.email || c.slug}</div>
            </div>
            <div className="flex items-center gap-2">
              <StatusPill status={c.status} />
              {c.status === "ARCHIVED" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => patch({ status: "PENDING" })}
                  className="rounded-full bg-ocean px-4 py-2 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-40"
                >
                  Restore to pending
                </button>
              ) : c.status !== "APPROVED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => patch({ status: "APPROVED" })}
                  className="rounded-full bg-ocean px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-surface-raised-sm disabled:opacity-40"
                >
                  Approve
                </button>
              )}
              {c.status === "APPROVED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => patch({ status: "SUSPENDED" })}
                  className="rounded-full border border-red-200 px-4 py-2 text-xs font-bold uppercase tracking-wider text-red-700 transition-colors hover:bg-red-50 disabled:opacity-40"
                >
                  Suspend
                </button>
              )}
              {c.status !== "ARCHIVED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    if (window.confirm("Remove this profile from the website and booking roster? Existing appointments and financial history will be retained.")) {
                      if (await patch({ status: "ARCHIVED" })) onClose();
                    }
                  }}
                  className="rounded-full border border-red-200 px-4 py-2 text-xs font-bold uppercase tracking-wider text-red-700 hover:bg-red-50 disabled:opacity-40"
                >
                  Remove profile
                </button>
              )}
            </div>
          </div>

          <section aria-labelledby="consultant-commission-heading" className="space-y-3 border-y border-ocean/10 py-4">
            <h3 id="consultant-commission-heading" className="text-sm font-semibold text-ocean-deep">
              Consultant commission
            </h3>
            <p id="consultant-commission-help" className="text-sm text-ink-muted">
              Current share: <strong>{c.effectiveCommissionBps / 100}%</strong>
              {c.commissionBps === null ? " (default)." : " (custom)."} The clinic receives the rest.
              Changes apply to new bookings only.
            </p>
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                void saveCommission(Math.round(Number(commissionPct) * 100));
              }}
            >
              <Field label="Custom consultant share (%)">
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  required
                  value={commissionPct}
                  onChange={(event) => {
                    setCommissionPct(event.target.value);
                    setCommissionNotice("");
                  }}
                  placeholder={String(detail.defaultCommissionBps / 100)}
                  aria-describedby="consultant-commission-help"
                  className={inputClass}
                />
              </Field>
              <button
                type="submit"
                disabled={busy || commissionPct === "" || Math.round(Number(commissionPct) * 100) === c.commissionBps}
                className="min-h-11 rounded-full bg-ocean px-5 py-2.5 text-xs font-bold text-white shadow-surface-raised-sm disabled:opacity-40"
              >
                Save commission
              </button>
              {c.commissionBps !== null && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void saveCommission(null)}
                  className="min-h-11 rounded-full border border-ocean/25 px-4 py-2.5 text-xs font-bold text-ocean-deep disabled:opacity-40"
                >
                  Use default ({detail.defaultCommissionBps / 100}%)
                </button>
              )}
            </form>
            {commissionNotice && <p role="status" className="text-sm text-emerald-700">{commissionNotice}</p>}
          </section>

          {c.status === "ARCHIVED" && (
            <p className="text-sm text-ink-muted">Restoring a curated profile makes its biography visible again. Approval is required for booking.</p>
          )}

          {/* Earnings summary */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["Earned", detail.balance.earnedMinor],
              ["Paid out", detail.balance.paidMinor],
              ["Reserved", detail.balance.reservedMinor],
              ["Payable", detail.balance.payableMinor],
            ].map(([label, value]) => (
              <div
                key={label as string}
                className="surface-inset rounded-soft p-3 text-center"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                  {label}
                </div>
                <div className="mt-1 text-lg font-bold tabular-nums text-ocean-deep">
                  {formatINR(value as number)}
                </div>
              </div>
            ))}
          </div>

          {/* Terms editor */}
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Session fee (₹)">
              <input
                type="number"
                min={1}
                value={feeRupees}
                onChange={(e) => setFeeRupees(e.target.value)}
                className={inputClass}
              />
            </Field>
            <button
              type="button"
              disabled={busy}
              onClick={() => patch({ feeRupees: Number(feeRupees) })}
              className="rounded-full bg-ocean px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-surface-raised-sm disabled:opacity-40"
            >
              Save session fee
            </button>
          </div>

          {/* Services offered */}
          <div>
            <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Services offered
            </h4>
            <p className="mb-3 text-[11px] italic text-ink-muted">
              Clients booking these services can choose this consultant.
            </p>
            {detail.allServices.length === 0 ? (
              <p className="text-xs italic text-ink-muted">
                No active services to assign.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {detail.allServices.map((svc) => {
                    const checked = serviceIds.includes(svc.id);
                    return (
                      <label
                        key={svc.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-soft border px-3 py-2 text-sm transition-colors ${
                          checked
                            ? "border-ocean/40 bg-surface-sunken text-ocean-deep"
                            : "border-ocean/15 text-ink hover:bg-surface-sunken/60"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setServiceIds((prev) =>
                              e.target.checked
                                ? [...prev, svc.id]
                                : prev.filter((x) => x !== svc.id),
                            )
                          }
                          className="h-4 w-4 accent-ocean"
                        />
                        {svc.name}
                      </label>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => patch({ serviceIds })}
                  className="mt-3 rounded-full bg-ocean px-5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-surface-raised-sm disabled:opacity-40"
                >
                  Save services
                </button>
              </>
            )}
          </div>

          <div>
            <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Service pricing
            </h4>
            <p className="mb-3 text-[11px] italic text-ink-muted">
              Set the price for paid services. The discovery call is fixed at ₹0.
              These prices apply only to new bookings; completed and existing
              appointments retain their recorded amount.
            </p>
            {c.services.length === 0 ? (
              <p className="text-xs italic text-ink-muted">
                Assign services above before setting their prices.
              </p>
            ) : (
              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (busy || paidServices.length === 0) return;
                  void patch({
                    servicePrices: paidServices.map((service) => ({
                      serviceId: service.id,
                      feeRupees: Number(servicePrices[service.id] ?? service.feeMinor / 100),
                    })),
                  });
                }}
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {c.services.map((service) => (
                    <Field key={service.id} label={`${service.name} (₹)`}>
                      {service.slug === FREE_CALL_SLUG ? (
                        <input className={inputClass} value="0" readOnly />
                      ) : (
                        <input
                          type="number"
                          min={0.01}
                          step={0.01}
                          required
                          value={servicePrices[service.id] ?? String(service.feeMinor / 100)}
                          onChange={(event) =>
                            setServicePrices((current) => ({
                              ...current,
                              [service.id]: event.target.value,
                            }))
                          }
                          className={inputClass}
                          aria-label={`${service.name} price in rupees`}
                        />
                      )}
                    </Field>
                  ))}
                </div>
                {paidServices.length > 0 && (
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-11 rounded-full bg-ocean px-5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-surface-raised-sm disabled:opacity-40"
                  >
                    Save service prices
                  </button>
                )}
              </form>
            )}
          </div>

          {/* Availability */}
          <div>
            <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Weekly working hours
            </h4>
            <p className="mb-3 text-[11px] italic text-ink-muted">
              Enable each working day and enter its start and end times. The
              booking page creates 50-minute sessions at hourly intervals that
              fit within the selected hours.
            </p>
            <div className="space-y-2">
              {availability.map((row, index) => (
                <div
                  key={row.dayOfWeek}
                  className="surface-inset grid grid-cols-[72px_1fr_1fr] items-end gap-3 rounded-soft p-3"
                >
                  <label className="flex items-center gap-2 pb-2 text-sm font-semibold text-ocean-deep">
                    <input
                      type="checkbox"
                      checked={row.enabled}
                      onChange={(e) =>
                        setAvailability((current) =>
                          current.map((item, i) =>
                            i === index
                              ? { ...item, enabled: e.target.checked }
                              : item,
                          ),
                        )
                      }
                      className="h-4 w-4 accent-ocean"
                    />
                    {DAYS[row.dayOfWeek]}
                  </label>
                  <Field label="Start">
                    <input
                      type="time"
                      step={60}
                      value={row.startTime}
                      disabled={!row.enabled}
                      onChange={(e) => {
                        const startTime = e.target.value;
                        setAvailability((current) =>
                          current.map((item, i) =>
                            i === index
                              ? { ...item, startTime }
                              : item,
                          ),
                        );
                      }}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="End">
                    <input
                      type="time"
                      step={60}
                      value={row.endTime}
                      disabled={!row.enabled}
                      onChange={(e) =>
                        setAvailability((current) =>
                          current.map((item, i) =>
                            i === index
                              ? { ...item, endTime: e.target.value }
                              : item,
                          ),
                        )
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>
              ))}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                patch({
                  availability: availability
                    .filter((row) => row.enabled)
                    .map(({ dayOfWeek, startTime, endTime }) => ({
                      dayOfWeek,
                      startTime,
                      endTime,
                    })),
                })
              }
              className="mt-3 rounded-full bg-ocean px-5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-surface-raised-sm disabled:opacity-40"
            >
              Save working hours
            </button>
          </div>

          {/* Payout history */}
          <div>
            <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Payout history
            </h4>
            {detail.payouts.length === 0 ? (
              <p className="text-xs italic text-ink-muted">No payouts yet.</p>
            ) : (
              <div className="space-y-2">
                {detail.payouts.map((p) => (
                  <div
                    key={p.id}
                    className="surface-inset flex flex-wrap items-center justify-between gap-2 rounded-soft px-4 py-2.5 text-xs"
                  >
                    <span className="font-mono text-ink-muted">
                      {formatDate(p.createdAt)}
                    </span>
                    <span className="font-semibold tabular-nums text-ink">
                      {formatINR(p.amountMinor)}
                    </span>
                    <span className="font-mono text-ink-muted">
                      {p.reference || "—"}
                    </span>
                    <StatusPill status={p.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent appointments */}
          <div>
            <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Recent appointments
            </h4>
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1 text-xs">
              {detail.recentBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-ocean/5 py-1.5"
                >
                  <span className="text-ink-muted">
                    {formatDateTime(b.dateTime)}
                  </span>
                  <span className="font-medium text-ink">{b.client.name}</span>
                  <span className="text-ink-muted">{b.service.name}</span>
                  <span className="tabular-nums font-semibold text-ink">
                    {formatINR(b.amountMinor)}
                  </span>
                  <StatusPill status={b.status} />
                </div>
              ))}
            </div>
          </div>

          {/* Earnings ledger */}
          <div>
            <h4 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Earnings ledger (latest 50)
            </h4>
            <div className="max-h-56 overflow-y-auto pr-1">
              <table className="w-full text-xs">
                <tbody>
                  {detail.earningsEntries.map((entry) => (
                    <tr key={entry.id} className="border-b border-ocean/5">
                      <td className="py-1.5 pr-3 font-mono text-[10px] text-ink-muted">
                        {formatDate(entry.createdAt)}
                      </td>
                      <td className="py-1.5 pr-3 font-semibold text-ocean-deep">
                        {titleCase(entry.entryType)}
                      </td>
                      <td
                        className={`py-1.5 text-right font-semibold tabular-nums ${entry.amountMinor < 0 ? "text-red-700" : "text-ink"}`}
                      >
                        {formatINR(entry.amountMinor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
