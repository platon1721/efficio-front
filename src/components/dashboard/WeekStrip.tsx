// import { useState } from 'react';

interface DayShift {
    day: string;      // 'MON', 'TUE'...
    date: string;     // '17 Aug'
    shift?: string;   // '12:00 – 20:00'
    today?: boolean;
}

/**
 * 7-day week strip with gently slanted (parallelogram) cards.
 * The card shape is skewed; the content stays upright. The active day
 * gets a "TODAY" badge above it, a blue border and an underline.
 * Placeholder data — real shifts come from the Schedule module.
 */
export function WeekStrip() {
    // const [weekOffset, setWeekOffset] = useState(0);

    const days: DayShift[] = [
        { day: 'MON', date: '17 Aug' },
        { day: 'TUE', date: '18 Aug', shift: '12:00 – 20:00' },
        { day: 'WED', date: '19 Aug', shift: '14:00 – 22:00' },
        { day: 'THU', date: '20 Aug', shift: '10:00 – 18:00', today: true },
        { day: 'FRI', date: '21 Aug' },
        { day: 'SAT', date: '22 Aug', shift: '16:00 – 00:00' },
        { day: 'SUN', date: '23 Aug' },
    ];

    return (
        <div className="flex items-stretch gap-1.5">
            {days.map((d, i) => {
                const isOff = !d.shift;
                return (
                    <div key={i} className="relative flex-1">
                        {/* TODAY badge — sits above the card */}
                        {d.today && (
                            <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2">
                <span className="rounded-lg bg-brand-gradient px-3 py-1 text-xs font-bold tracking-wide text-white shadow-sm">
                  TODAY
                </span>
                            </div>
                        )}

                        {/* Slanted card */}
                        <div
                            className={`h-full rounded-xl border px-3 pb-3 pt-5 ${
                                d.today
                                    ? 'border-2 border-brand-500 bg-brand-50/40'
                                    : isOff
                                        ? 'border-gray-200 bg-gray-50/60'
                                        : 'border-gray-200 bg-green-50/30'
                            }`}
                            style={{ transform: 'skewX(-6deg)' }}
                        >
                            {/* Content — counter-skewed so text is upright */}
                            <div style={{ transform: 'skewX(6deg)' }} className="text-center">
                                <div className={`text-base font-bold ${d.today ? 'text-brand-700' : 'text-gray-800'}`}>
                                    {d.day}
                                </div>
                                <div className="mt-0.5 text-sm text-gray-400">{d.date}</div>

                                {/* Status dot */}
                                <div className="my-3 flex justify-center">
                  <span
                      className={`h-3 w-3 rounded-full ${
                          d.today ? 'bg-brand-500' : isOff ? 'bg-gray-400' : 'bg-green-500'
                      }`}
                  />
                                </div>

                                {/* Shift or OFF */}
                                <div
                                    className={`whitespace-nowrap text-sm font-semibold ${
                                        d.today ? 'text-brand-700' : isOff ? 'text-gray-400' : 'text-green-600'
                                    }`}
                                >
                                    {isOff ? 'OFF' : d.shift}
                                </div>
                            </div>
                        </div>

                        {/* Active underline */}
                        {d.today && (
                            <div className="mx-auto mt-1 h-1 w-4/5 rounded-full bg-brand-600" />
                        )}
                    </div>
                );
            })}
        </div>
    );
}