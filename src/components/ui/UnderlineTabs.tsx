export interface TabItem<K extends string> {
    key: K;
    label: string;
    /** Shown as a badge when set; pass undefined to hide it. */
    count?: number;
}

/** The page's main split (whose items, or which status): underlined tabs. */
export function UnderlineTabs<K extends string>({
    items, active, onChange,
}: {
    items: TabItem<K>[];
    active: K;
    onChange: (k: K) => void;
}) {
    return (
        <div role="tablist" className="flex gap-7 overflow-x-auto border-b border-gray-200">
            {items.map((t) => {
                const on = active === t.key;
                return (
                    <button
                        key={t.key}
                        role="tab"
                        aria-selected={on}
                        onClick={() => onChange(t.key)}
                        className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 pb-3 pt-1 text-sm transition ${
                            on ? 'border-emerald-600 font-semibold text-emerald-700' : 'border-transparent text-gray-500 hover:text-gray-800'
                        }`}
                    >
                        {t.label}
                        {t.count !== undefined && (
                            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${on ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                                {t.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
