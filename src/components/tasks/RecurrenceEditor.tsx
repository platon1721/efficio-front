import { Repeat } from 'lucide-react';
import type { Recurrence, RecurrenceFrequency, WeekDay } from '../../types/api';
import { WEEK, WORKDAYS, describeRecurrence, recurrenceProblem } from './recurrence';

const field = 'rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';
const units: Record<RecurrenceFrequency, [string, string]> = {
    Daily: ['day', 'days'], Weekly: ['week', 'weeks'], Monthly: ['month', 'months'],
};
type EndKind = 'never' | 'on' | 'after';

/**
 * Builds a repeat rule: every N days / weeks / months, which weekdays or which
 * day of the month, and when it ends. The summary line reads the rule back.
 */
export function RecurrenceEditor({ value, onChange, dayOfMonth }: {
    value: Recurrence;
    onChange: (r: Recurrence) => void;
    /** Day of month of the first repeat, offered as the default monthly date. */
    dayOfMonth?: number;
}) {
    const set = (patch: Partial<Recurrence>) => onChange({ ...value, ...patch });
    const end: EndKind = value.endsOn ? 'on' : value.maxOccurrences ? 'after' : 'never';
    const toggleDay = (d: WeekDay) =>
        set({ weekDays: value.weekDays.includes(d) ? value.weekDays.filter((x) => x !== d) : [...value.weekDays, d] });
    const problem = recurrenceProblem(value);
    const n = value.interval || 1;

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
                <span>Every</span>
                <input type="number" min={1} max={365} value={value.interval}
                    onChange={(e) => set({ interval: Math.max(1, Number(e.target.value) || 1) })}
                    className={`${field} w-16 tabular-nums`} aria-label="Interval" />
                <select value={value.frequency} aria-label="Unit"
                    onChange={(e) => {
                        const frequency = e.target.value as RecurrenceFrequency;
                        set({
                            frequency,
                            weekDays: frequency === 'Weekly' && value.weekDays.length === 0 ? ['Monday'] : value.weekDays,
                            monthlyMode: frequency === 'Monthly' ? value.monthlyMode ?? 'DayOfMonth' : value.monthlyMode,
                            monthDay: frequency === 'Monthly' ? value.monthDay ?? dayOfMonth ?? 1 : value.monthDay,
                        });
                    }}
                    className={field}>
                    {(Object.keys(units) as RecurrenceFrequency[]).map((f) => (
                        <option key={f} value={f}>{n === 1 ? units[f][0] : units[f][1]}</option>
                    ))}
                </select>
            </div>

            {value.frequency === 'Weekly' && (
                <div>
                    <div className="flex flex-wrap gap-1.5">
                        {WEEK.map((d) => {
                            const on = value.weekDays.includes(d);
                            return (
                                <button key={d} type="button" onClick={() => toggleDay(d)} aria-pressed={on} title={d}
                                    className={`h-9 w-11 rounded-lg border text-xs font-semibold transition ${on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'}`}>
                                    {d.slice(0, 2)}
                                </button>
                            );
                        })}
                    </div>
                    <div className="mt-1.5 flex gap-3 text-xs">
                        <button type="button" onClick={() => set({ weekDays: WORKDAYS })} className="font-medium text-brand-600 hover:text-brand-800">Workdays</button>
                        <button type="button" onClick={() => set({ weekDays: WEEK })} className="font-medium text-brand-600 hover:text-brand-800">Every day</button>
                    </div>
                </div>
            )}

            {value.frequency === 'Monthly' && (
                <div className="space-y-2 text-sm text-gray-700">
                    <label className="flex items-center gap-2">
                        <input type="radio" checked={(value.monthlyMode ?? 'DayOfMonth') === 'DayOfMonth'} onChange={() => set({ monthlyMode: 'DayOfMonth', monthDay: value.monthDay ?? dayOfMonth ?? 1 })} className="accent-brand-600" />
                        On day
                        <input type="number" min={1} max={31} value={value.monthDay ?? dayOfMonth ?? 1}
                            onChange={(e) => set({ monthlyMode: 'DayOfMonth', monthDay: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })}
                            className={`${field} w-16 tabular-nums`} aria-label="Day of month" />
                    </label>
                    <label className="flex items-center gap-2">
                        <input type="radio" checked={value.monthlyMode === 'LastDay'} onChange={() => set({ monthlyMode: 'LastDay' })} className="accent-brand-600" />
                        On the last day of the month
                    </label>
                    <label className="flex flex-wrap items-center gap-2">
                        <input type="radio" checked={value.monthlyMode === 'NthWeekday'} onChange={() => set({ monthlyMode: 'NthWeekday', monthWeek: value.monthWeek ?? 1, monthWeekDay: value.monthWeekDay ?? 'Monday' })} className="accent-brand-600" />
                        On the
                        <select value={value.monthWeek ?? 1} onChange={(e) => set({ monthlyMode: 'NthWeekday', monthWeek: Number(e.target.value), monthWeekDay: value.monthWeekDay ?? 'Monday' })} className={field} aria-label="Week of month">
                            <option value={1}>first</option><option value={2}>second</option><option value={3}>third</option><option value={4}>fourth</option><option value={5}>last</option>
                        </select>
                        <select value={value.monthWeekDay ?? 'Monday'} onChange={(e) => set({ monthlyMode: 'NthWeekday', monthWeek: value.monthWeek ?? 1, monthWeekDay: e.target.value as WeekDay })} className={field} aria-label="Weekday">
                            {WEEK.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </label>
                </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
                <span>Ends</span>
                <select value={end} aria-label="Ends"
                    onChange={(e) => {
                        const k = e.target.value as EndKind;
                        set(k === 'never' ? { endsOn: null, maxOccurrences: null }
                            : k === 'on' ? { endsOn: new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10), maxOccurrences: null }
                                : { endsOn: null, maxOccurrences: 10 });
                    }}
                    className={field}>
                    <option value="never">never</option>
                    <option value="on">on a date</option>
                    <option value="after">after a number of times</option>
                </select>
                {end === 'on' && (
                    <input type="date" value={value.endsOn ?? ''} onChange={(e) => set({ endsOn: e.target.value || null })} className={field} aria-label="End date" />
                )}
                {end === 'after' && (
                    <>
                        <input type="number" min={2} max={999} value={value.maxOccurrences ?? 10}
                            onChange={(e) => set({ maxOccurrences: Number(e.target.value) || 2 })}
                            className={`${field} w-20 tabular-nums`} aria-label="Number of times" />
                        <span>times</span>
                    </>
                )}
            </div>

            <p className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${problem ? 'bg-amber-50 text-amber-800' : 'bg-brand-50 text-brand-800'}`}>
                <Repeat className="h-3.5 w-3.5 shrink-0" />
                {problem ? `To repeat, ${problem}.` : `${describeRecurrence(value, { withEnd: true })}. Repeats are created two weeks ahead.`}
            </p>
        </div>
    );
}
