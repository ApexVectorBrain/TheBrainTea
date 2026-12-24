export const SESSION_MINUTES = 50;
export const SLOT_INTERVAL_MINUTES = 60;
const FREE_CALL_MINUTES = 15;
const LEGACY_WINDOW_MINUTES = 5 * 60;

export interface WorkingWindow {
  startTime: string;
  endTime: string;
}

export interface GeneratedSlot {
  startTime: string;
  endTime: string;
}

const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function timeToMinutes(value: string): number | null {
  if (!TIME_RE.test(value)) return null;
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function minutesToTime(value: number): string {
  const hour = Math.floor(value / 60);
  const minute = value % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** Working windows can have any length within the same day. */
export function workingWindowError(window: WorkingWindow): string | null {
  const start = timeToMinutes(window.startTime);
  const end = timeToMinutes(window.endTime);
  if (start === null || end === null) return "Use a valid time in HH:MM format";
  if (end <= start) return "End time must be after start time on the same day";
  return null;
}

/** Resolve a configured window, retaining the previous interpretation of legacy multi-row days. */
export function resolveWorkingWindow(windows: WorkingWindow[]): WorkingWindow | null {
  if (windows.length === 1) {
    return workingWindowError(windows[0]) ? null : windows[0];
  }

  const legacyWindow = windows.find((window) => {
    const start = timeToMinutes(window.startTime);
    const end = timeToMinutes(window.endTime);
    return start !== null && end !== null && end - start === LEGACY_WINDOW_MINUTES;
  });
  if (legacyWindow) return legacyWindow;

  const earliestStart = windows
    .map((window) => timeToMinutes(window.startTime))
    .filter((value): value is number => value !== null)
    .sort((a, b) => a - b)[0];
  if (earliestStart === undefined || earliestStart + LEGACY_WINDOW_MINUTES >= 24 * 60) {
    return null;
  }
  return {
    startTime: minutesToTime(earliestStart),
    endTime: minutesToTime(earliestStart + LEGACY_WINDOW_MINUTES),
  };
}

function generateWindowSlots(
  window: WorkingWindow,
  duration: number,
  interval: number,
): GeneratedSlot[] {
  if (workingWindowError(window)) return [];
  const start = timeToMinutes(window.startTime)!;
  const end = timeToMinutes(window.endTime)!;
  const slots: GeneratedSlot[] = [];
  for (let time = start; time + duration <= end; time += interval) {
    slots.push({ startTime: minutesToTime(time), endTime: minutesToTime(time + duration) });
  }
  return slots;
}

/** Generate 50-minute sessions at hourly intervals from the configured start. */
export function generateSlots(window: WorkingWindow): GeneratedSlot[] {
  return generateWindowSlots(window, SESSION_MINUTES, SLOT_INTERVAL_MINUTES);
}

export function generateSlotsForWindows(windows: WorkingWindow[]): GeneratedSlot[] {
  const window = resolveWorkingWindow(windows);
  return window ? generateSlots(window) : [];
}

/** True when a proposed session touches any part of the normal duty window. */
export function sessionOverlapsWorkingHours(
  startTime: string,
  durationMinutes: number,
  windows: WorkingWindow[],
): boolean {
  const sessionStart = timeToMinutes(startTime);
  const window = resolveWorkingWindow(windows);
  if (sessionStart === null || !window || durationMinutes <= 0) return false;
  const windowStart = timeToMinutes(window.startTime)!;
  const windowEnd = timeToMinutes(window.endTime)!;
  return sessionStart < windowEnd && sessionStart + durationMinutes > windowStart;
}

export function isGeneratedSlotStart(startTime: string, windows: WorkingWindow[]): boolean {
  return generateSlotsForWindows(windows).some((slot) => slot.startTime === startTime);
}

/** Generate quarter-hour calls that fit within the configured window. */
export function generateFreeCallSlots(windows: WorkingWindow[]): GeneratedSlot[] {
  const window = resolveWorkingWindow(windows);
  return window ? generateWindowSlots(window, FREE_CALL_MINUTES, FREE_CALL_MINUTES) : [];
}
