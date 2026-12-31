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
        // The line is a shadow under the tabs: a border they reach over by a pixel makes the row scroll up and down.
        <div role="tablist" className="flex gap-7 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-gray-200)]">
            {items.map((t) => {
                const on = active === t.key;
                return (
                    <button
                        key={t.key}
                        role="tab"
                        aria-selected={on}
                        onClick={() => onChange(t.key)}
                        className={`inline-flex shrink-0 items-center gap-2 border-b-2 pb-3 pt-1 text-sm transition ${
                            on ? 'border-brand-600 font-semibold text-brand-700' : 'border-transparent text-gray-500 hover:text-gray-800'
                        }`}
                    >
                        {t.label}
                        {t.count !== undefined && (
                            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${on ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-600'}`}>
                                {t.count}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
