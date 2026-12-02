import { getAccessTokenFromTokenVault } from "@auth0/ai-vercel";
import { TokenVaultError } from "@auth0/ai/interrupts";
import { z } from "zod";

export const calendarInput = z.object({
  timeMin: z.iso.datetime({ offset: true }).optional(),
  timeMax: z.iso.datetime({ offset: true }).optional(),
});
export const draftInput = z.object({
  to: z.email(),
  subject: z.string().min(1).max(998).regex(/^[^\r\n]+$/),
  body: z.string().min(1).max(100000),
});

async function google(url: string, init?: RequestInit) {
  const token = getAccessTokenFromTokenVault();
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
  if (response.status === 401 || response.status === 403) {
    throw new TokenVaultError("Google authorization required. Check granted scopes and API enablement.");
  }
  if (!response.ok) throw new Error(`Google API request failed (${response.status})`);
  return response.json();
}

type CalendarDate = { dateTime?: string; date?: string; timeZone?: string };

function parseOffsetMinutes(iso: string): { label: string; minutes: number } | null {
  const match = iso.match(/(Z|[+-]\d{2}:\d{2})$/i);
  if (!match) return null;
  const raw = match[1].toUpperCase();
  if (raw === "Z" || raw === "+00:00" || raw === "-00:00") return { label: "UTC", minutes: 0 };
  const sign = raw[0] === "-" ? -1 : 1;
  const [hours, mins] = raw.slice(1).split(":").map(Number);
  return { label: `UTC${raw}`, minutes: sign * (hours * 60 + mins) };
}

function formatWithOffset(startIso: string, endIso?: string): string | undefined {
  const offset = parseOffsetMinutes(startIso);
  const startDate = new Date(startIso);
  if (!offset || Number.isNaN(startDate.getTime())) return undefined;
  const shiftedStart = new Date(startDate.getTime() + offset.minutes * 60000);
  const dateFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", dateStyle: "medium" });
  const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", timeStyle: "short" });
  const startDay = dateFmt.format(shiftedStart);
  const startTime = timeFmt.format(shiftedStart);
  if (endIso) {
    const endDate = new Date(endIso);
    if (!Number.isNaN(endDate.getTime())) {
      const shiftedEnd = new Date(endDate.getTime() + offset.minutes * 60000);
      const endDay = dateFmt.format(shiftedEnd);
      const endTime = timeFmt.format(shiftedEnd);
      return startDay === endDay
        ? `${startDay}, ${startTime} – ${endTime} ${offset.label}`
        : `${startDay}, ${startTime} – ${endDay}, ${endTime} ${offset.label}`;
    }
  }
  return `${startDay}, ${startTime} ${offset.label}`;
}

function previousIsoDate(isoDate: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return undefined;
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return undefined;
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function formatEventTime(start?: CalendarDate, end?: CalendarDate, calendarTimeZone?: string): string | undefined {
  if (start?.date) {
    const inclusiveEnd = end?.date ? previousIsoDate(end.date) : undefined;
    return inclusiveEnd && inclusiveEnd > start.date
      ? `${start.date} to ${inclusiveEnd} (All day)`
      : `${start.date} (All day)`;
  }
  if (!start?.dateTime) return undefined;
  const startDate = new Date(start.dateTime);
  if (Number.isNaN(startDate.getTime())) return undefined;
  const iana = start.timeZone || end?.timeZone || calendarTimeZone;
  if (iana) {
    try {
      const dateFmt = new Intl.DateTimeFormat("en-US", { timeZone: iana, dateStyle: "medium" });
      const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: iana, timeStyle: "short" });
      const tzPart = new Intl.DateTimeFormat("en-US", { timeZone: iana, timeZoneName: "short" })
        .formatToParts(startDate)
        .find((p) => p.type === "timeZoneName")?.value ?? iana;
      const startDay = dateFmt.format(startDate);
      const startTime = timeFmt.format(startDate);
      if (end?.dateTime) {
        const endDate = new Date(end.dateTime);
        if (!Number.isNaN(endDate.getTime())) {
          const endDay = dateFmt.format(endDate);
          const endTime = timeFmt.format(endDate);
          return startDay === endDay
            ? `${startDay}, ${startTime} – ${endTime} ${tzPart}`
            : `${startDay}, ${startTime} – ${endDay}, ${endTime} ${tzPart}`;
        }
      }
      return `${startDay}, ${startTime} ${tzPart}`;
    } catch {
      // Fall back to explicit offset formatting when IANA zone is invalid.
    }
  }
  return formatWithOffset(start.dateTime, end?.dateTime);
}

export function formatUserNow(now: Date, timeZone?: string): { timeZone: string; formatted: string } {
  let resolved = "UTC";
  if (timeZone) {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone });
      resolved = timeZone;
    } catch {
      resolved = "UTC";
    }
  }
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: resolved,
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(now);
  return { timeZone: resolved, formatted: `${formatted} (${resolved})` };
}

export async function listCalendarEvents(input: z.infer<typeof calendarInput>) {
  const { timeMin, timeMax } = calendarInput.parse(input);
  const start = new Date(timeMin ?? Date.now());
  const end = new Date(timeMax ?? start.getTime() + 7 * 86400000);
  if (end <= start) throw new Error("End time must be after start time");
  const query = new URLSearchParams({
    timeMin: start.toISOString(), timeMax: end.toISOString(),
    singleEvents: "true", orderBy: "startTime", maxResults: "100",
  });
  const data = await google(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${query}`);
  const calendarTimeZone: string | undefined = typeof data.timeZone === "string" && data.timeZone ? data.timeZone : undefined;
  return {
    count: (data.items ?? []).length,
    ...(calendarTimeZone ? { timeZone: calendarTimeZone } : {}),
    events: (data.items ?? []).map((event: { id: string; summary?: string; start?: CalendarDate; end?: CalendarDate; htmlLink?: string }) => {
      const displayTime = formatEventTime(event.start, event.end, calendarTimeZone);
      return {
        id: event.id,
        summary: event.summary ?? "(Untitled)",
        start: event.start,
        end: event.end,
        ...(displayTime ? { displayTime } : {}),
        url: event.htmlLink,
      };
    }),
    hasMore: Boolean(data.nextPageToken),
  };
}

export async function createGmailDraft(input: z.infer<typeof draftInput>) {
  const { to, subject, body } = draftInput.parse(input);
  const mime = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${Buffer.from(subject).toString("base64")}?=`,
    "MIME-Version: 1.0", 'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64", "",
    Buffer.from(body).toString("base64").match(/.{1,76}/g)?.join("\r\n") ?? "",
  ].join("\r\n");
  const data = await google("https://gmail.googleapis.com/gmail/v1/users/me/drafts", {
    method: "POST", body: JSON.stringify({ message: { raw: Buffer.from(mime).toString("base64url") } }),
  });
  return { draftId: data.id, status: "draft_created_not_sent" };
}
