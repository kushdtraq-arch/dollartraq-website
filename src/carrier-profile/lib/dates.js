/*
| How the broker panel shows dates and times (QA DT-UI-09 / IMP-12).
|
| One US format everywhere on screen:
|   formatDate      "Dec 7, 2026"
|   formatDateTime  "Dec 7, 2026, 7:30 PM"
|   formatTime      "7:30 PM"           (when the day is clear from context)
|   formatShortDate "Dec 7"             (compact labels that already left the year out)
|
| Display only. Form inputs, values sent to the API, CSV contents and file
| names keep their own machine formats and must not use these.
|
| Every function takes a Date, an ISO string, a millisecond timestamp, or the
| "11/13/26", "11/13/26 07:30 PM" and "08 Oct, 2026" strings some API
| endpoints still send.
| A calendar date with no time ("2026-11-13") is read as that day locally, so
| it never slides back a day in US time zones. Missing or unreadable values
| return `fallback` ("—" unless the caller passes its own).
*/

const LOCALE = 'en-US';

export const EMPTY = '—';

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const SQL_DATE_TIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/;
const US_NUMERIC = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})(?:[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp][Mm])?)?$/;
// Days the API writes out: "08 Oct, 2026", "8 Oct 2026", "Oct 08, 2026".
const DAY_MONTH_YEAR = /^(\d{1,2}) ([A-Za-z]{3})[a-z]*\.?,? (\d{4})$/;
const MONTH_DAY_YEAR = /^([A-Za-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})$/;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function localDay(y, m, d, h = 0, min = 0, s = 0) {
    const date = new Date(y, m - 1, d, h, min, s);
    // Reject rollovers such as Feb 31 becoming Mar 3.
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

/**
 * The value as `{ date, dateOnly }`, or null when it is missing or unreadable.
 * `dateOnly` is true for a calendar day with no time of day.
 */
export function parseDisplayDate(value) {
    if (value === null || value === undefined || value === '') return null;

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : { date: new Date(value.getTime()), dateOnly: false };
    }

    if (typeof value === 'number') {
        const date = new Date(value);
        return Number.isFinite(value) && !Number.isNaN(date.getTime()) ? { date, dateOnly: false } : null;
    }

    if (typeof value !== 'string') return null;
    const text = value.trim();
    if (!text) return null;

    let m = DATE_ONLY.exec(text);
    if (m) {
        const date = localDay(Number(m[1]), Number(m[2]), Number(m[3]));
        return date ? { date, dateOnly: true } : null;
    }

    m = US_NUMERIC.exec(text);
    if (m) {
        const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
        if (m[4] === undefined) {
            const date = localDay(year, Number(m[1]), Number(m[2]));
            return date ? { date, dateOnly: true } : null;
        }
        let hour = Number(m[4]);
        const period = m[7]?.toUpperCase();
        if (period === 'PM' && hour < 12) hour += 12;
        if (period === 'AM' && hour === 12) hour = 0;
        const date = localDay(year, Number(m[1]), Number(m[2]), hour, Number(m[5]), Number(m[6] || 0));
        return date ? { date, dateOnly: false } : null;
    }

    const dmy = DAY_MONTH_YEAR.exec(text);
    const mdy = dmy ? null : MONTH_DAY_YEAR.exec(text);
    if (dmy || mdy) {
        const [year, monthName, day] = dmy ? [dmy[3], dmy[2], dmy[1]] : [mdy[3], mdy[1], mdy[2]];
        const month = MONTHS.indexOf(monthName.toLowerCase()) + 1;
        const date = month ? localDay(Number(year), month, Number(day)) : null;
        return date ? { date, dateOnly: true } : null;
    }

    // "2026-11-13 19:30:00" (no zone) is local time; Safari can't read it with the space.
    const date = new Date(SQL_DATE_TIME.test(text) ? text.replace(' ', 'T') : text);
    return Number.isNaN(date.getTime()) ? null : { date, dateOnly: false };
}

/** The value as a Date, or null when missing or unreadable. */
export function toDate(value) {
    return parseDisplayDate(value)?.date ?? null;
}

// Newer ICU puts a narrow no-break space before AM/PM; show a plain one.
const tidy = (text) => text.replace(/[\u202f\u00a0]/g, ' ');

function render(value, parts, { fallback = EMPTY, timeZone, weekday = false } = {}) {
    const parsed = parseDisplayDate(value);
    if (!parsed) return fallback;

    const options = { ...parts };
    if (weekday) options.weekday = weekday === 'long' ? 'long' : 'short';
    // A calendar day has no instant to move between zones.
    if (timeZone && !parsed.dateOnly) options.timeZone = timeZone;

    try {
        return tidy(parsed.date.toLocaleString(LOCALE, options));
    } catch {
        delete options.timeZone;
        return tidy(parsed.date.toLocaleString(LOCALE, options));
    }
}

/** "Dec 7, 2026" ("Mon, Dec 7, 2026" with `weekday: true`, "Monday, …" with `weekday: 'long'`). */
export function formatDate(value, options) {
    return render(value, { month: 'short', day: 'numeric', year: 'numeric' }, options);
}

/** "Dec 7" ("Mon, Dec 7" with `weekday`), for compact labels that leave the year out. */
export function formatShortDate(value, options) {
    return render(value, { month: 'short', day: 'numeric' }, options);
}

/** "Dec 7, 2026, 7:30 PM". A calendar day with no time shows as the date alone. */
export function formatDateTime(value, options) {
    if (parseDisplayDate(value)?.dateOnly) return formatDate(value, options);
    return render(value, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }, options);
}

/** "7:30 PM". A calendar day with no time has no time to show, so it gets `fallback`. */
export function formatTime(value, { fallback = EMPTY, ...options } = {}) {
    if (parseDisplayDate(value)?.dateOnly) return fallback;
    return render(value, { hour: 'numeric', minute: '2-digit' }, { fallback, ...options });
}
