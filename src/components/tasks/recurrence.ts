import type { Recurrence, WeekDay } from '../../types/api';

export const WEEK: WeekDay[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const WORKDAYS: WeekDay[] = WEEK.slice(0, 5);
const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'last'];

export const localTimeZone = () => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; }
};

/** Weekday of a datetime-local value ("2027-01-04T10:00"), or today. */
export const weekDayOf = (local?: string): WeekDay => {
    const d = local ? new Date(local) : new Date();
    return WEEK[(d.getDay() + 6) % 7];
};

/** A sensible first rule: every week on the day the task starts. */
export const defaultRecurrence = (startLocal?: string): Recurrence => ({
    frequency: 'Weekly',
    interval: 1,
    weekDays: [weekDayOf(startLocal)],
    timeZoneId: localTimeZone(),
});

const plural = (n: number, word: string) => (n === 1 ? word : `${n} ${word}s`);
const short = (d: WeekDay) => d.slice(0, 3);

const listDays = (days: WeekDay[]) => {
    const sorted = WEEK.filter((d) => days.includes(d));
    if (sorted.length === 5 && WORKDAYS.every((d) => sorted.includes(d))) return 'workdays';
    if (sorted.length === 7) return 'every day of the week';
    return sorted.length <= 2 ? sorted.join(' and ') : sorted.map(short).join(', ');
};

/** "Every 2 weeks on Monday", "Every month on the last day", "Every workday". */
export function describeRecurrence(r: Recurrence, opts: { withEnd?: boolean } = {}): string {
    const n = Math.max(1, r.interval || 1);
    let text: string;
    if (r.frequency === 'Daily') {
        text = n === 1 ? 'Every day' : `Every ${n} days`;
    } else if (r.frequency === 'Weekly') {
        const days = listDays(r.weekDays.length ? r.weekDays : []);
        text = n === 1 && days === 'workdays' ? 'Every workday'
            : `Every ${plural(n, 'week')}${days ? ` on ${days}` : ''}`;
    } else {
        const every = `Every ${plural(n, 'month')}`;
        if (r.monthlyMode === 'LastDay') text = `${every} on the last day`;
        else if (r.monthlyMode === 'NthWeekday') text = `${every} on the ${ORDINAL[r.monthWeek ?? 1]} ${r.monthWeekDay ?? 'Monday'}`;
        else text = `${every} on day ${r.monthDay ?? 1}`;
    }
    if (opts.withEnd) {
        if (r.endsOn) text += `, until ${new Date(`${r.endsOn}T00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`;
        else if (r.maxOccurrences) text += `, ${r.maxOccurrences} times`;
    }
    return text;
}

/** What the API needs: drop response-only fields and anything the frequency does not use. */
export function cleanRecurrence(r: Recurrence): Recurrence {
    const monthly = r.frequency === 'Monthly';
    const mode = monthly ? r.monthlyMode ?? 'DayOfMonth' : null;
    return {
        frequency: r.frequency,
        interval: Math.max(1, Math.round(r.interval || 1)),
        weekDays: r.frequency === 'Weekly' ? r.weekDays : [],
        monthlyMode: mode,
        monthDay: mode === 'DayOfMonth' ? r.monthDay ?? 1 : null,
        monthWeek: mode === 'NthWeekday' ? r.monthWeek ?? 1 : null,
        monthWeekDay: mode === 'NthWeekday' ? r.monthWeekDay ?? 'Monday' : null,
        endsOn: r.endsOn || null,
        maxOccurrences: r.endsOn ? null : r.maxOccurrences || null,
        timeZoneId: r.timeZoneId || localTimeZone(),
    };
}

/** Something the rule still lacks before it can be saved. */
export function recurrenceProblem(r: Recurrence): string | null {
    if (r.frequency === 'Weekly' && r.weekDays.length === 0) return 'pick at least one weekday';
    if (r.maxOccurrences != null && !r.endsOn && (r.maxOccurrences < 2 || r.maxOccurrences > 999)) return 'repeat 2–999 times';
    return null;
}
