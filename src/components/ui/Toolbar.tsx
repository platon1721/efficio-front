import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

/** Closes a popover on an outside click or Escape. */
export function usePopover() {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
    }, [open]);
    return { open, setOpen, ref };
}

export const toolbarButton =
    'inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-600 transition hover:border-gray-300 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200';

const panel = 'absolute top-full z-30 mt-1.5 rounded-xl border border-gray-200 bg-white shadow-lg';

/** The row under the tabs: search first, then dropdowns. */
export function Toolbar({ children }: { children: ReactNode }) {
    return <div className="flex flex-wrap items-center gap-2.5">{children}</div>;
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
    return (
        <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-9 text-sm placeholder:text-gray-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
            {value && (
                <button onClick={() => onChange('')} title="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:bg-gray-100">
                    <X className="h-4 w-4" />
                </button>
            )}
        </div>
    );
}

export interface DropdownOption<T extends string> {
    value: T;
    label: string;
}

/** "Prefix: Value ▾" — a single choice from a short list. */
export function Dropdown<T extends string>({
    icon, prefix, value, options, onChange, align = 'left', valueLabel, footer,
}: {
    icon: ReactNode;
    prefix: string;
    value: T;
    options: DropdownOption<T>[];
    onChange: (v: T) => void;
    align?: 'left' | 'right';
    /** Overrides the shown value, e.g. a custom date range. */
    valueLabel?: string;
    /** Extra content under the options (e.g. custom range inputs). */
    footer?: (close: () => void) => ReactNode;
}) {
    const { open, setOpen, ref } = usePopover();
    const current = options.find((o) => o.value === value);

    return (
        <div ref={ref} className="relative">
            <button type="button" onClick={() => setOpen(!open)} className={toolbarButton} aria-haspopup="listbox" aria-expanded={open}>
                <span className="text-gray-500">{icon}</span>
                <span>{prefix}:</span>
                <span className="font-semibold text-gray-900">{valueLabel ?? current?.label ?? '—'}</span>
                <ChevronDown className={`h-4 w-4 text-gray-400 transition ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <div className={`${panel} min-w-full ${align === 'right' ? 'right-0' : 'left-0'}`}>
                    <ul role="listbox" className="max-h-[26rem] overflow-y-auto p-1">
                        {options.map((o) => {
                            const selected = o.value === value;
                            return (
                                <li key={o.value}>
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={selected}
                                        onClick={() => { onChange(o.value); setOpen(false); }}
                                        className={`flex w-full items-center justify-between gap-6 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm ${
                                            selected ? 'bg-emerald-50 font-medium text-emerald-800' : 'text-gray-700 hover:bg-gray-50'
                                        }`}
                                    >
                                        {o.label}
                                        {selected && <Check className="h-4 w-4 text-emerald-600" />}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    {footer && <div className="border-t border-gray-100 p-3">{footer(() => setOpen(false))}</div>}
                </div>
            )}
        </div>
    );
}

/** A toolbar button that opens a free-form panel (e.g. "Filters"), with a count of what is set. */
export function PopoverButton({
    icon, label, activeCount = 0, children, align = 'right', width = 'w-72',
}: {
    icon: ReactNode;
    label: string;
    activeCount?: number;
    children: (close: () => void) => ReactNode;
    align?: 'left' | 'right';
    width?: string;
}) {
    const { open, setOpen, ref } = usePopover();
    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                className={`${toolbarButton} ${activeCount ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : ''}`}
            >
                {icon}
                {label}
                {activeCount > 0 && <span className="rounded-full bg-emerald-600 px-1.5 text-xs font-semibold text-white">{activeCount}</span>}
            </button>
            {open && (
                <div className={`${panel} ${width} p-4 ${align === 'right' ? 'right-0' : 'left-0'}`}>
                    {children(() => setOpen(false))}
                </div>
            )}
        </div>
    );
}
