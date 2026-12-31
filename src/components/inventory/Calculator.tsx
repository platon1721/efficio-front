import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calculator as CalculatorIcon, Check, Delete, X } from 'lucide-react';
import { formatAmount } from '../../utils/numbers';
import { Overlay } from '../ui';

/** What is added up: the finished amounts, and the one being typed. */
interface Sum { parts: string[]; current: string }

/** The largest amount the API takes. */
const max = 1_000_000;
const totalOf = ({ parts, current }: Sum) => Number([...parts, current].reduce((sum, p) => sum + (Number(p) || 0), 0).toFixed(6));

function press(sum: Sum, key: string): Sum {
    const { parts, current } = sum;
    switch (key) {
        case 'AC': return { parts: [], current: '' };
        // Without anything typed it goes on with the last amount.
        case 'back': return current ? { parts, current: current.slice(0, -1) } : { parts: parts.slice(0, -1), current: parts[parts.length - 1]?.slice(0, -1) ?? '' };
        case '+': return Number(current) > 0 ? { parts: [...parts, formatAmount(Number(current))], current: '' } : sum;
        case '=': return totalOf(sum) > 0 ? { parts: [formatAmount(totalOf(sum))], current: '' } : { parts: [], current: '' };
        case '.': return current.includes('.') ? sum : { parts, current: `${current || '0'}.` };
        default: {
            const next = current === '0' || !current ? String(Number(key)) : current + key;
            return next.length > 9 ? sum : { parts, current: next };
        }
    }
}

const keys = ['7', '8', '9', 'AC', '4', '5', '6', 'back', '1', '2', '3', '+', '0', '00', '.', '='];
const typedKeys: Record<string, string> = { Backspace: 'back', Delete: 'AC', ',': '.' };

/** Adds up amounts, such as what is left in several open bottles. By touch, or typed on a keyboard. */
export function Calculator({ product, detail, unit, value, onApply, onClose }: {
    product: string;
    detail?: string;
    unit: string;
    /** What is in the field already; the first of the amounts. */
    value: number;
    onApply: (total: number) => void;
    onClose: () => void;
}) {
    const [sum, setSum] = useState<Sum>({ parts: value > 0 ? [formatAmount(value)] : [], current: '' });
    const total = totalOf(sum);
    const terms = [...sum.parts, ...(sum.current ? [sum.current] : [])];
    const apply = () => { if (total <= max) onApply(total); };

    const onKey = useRef<(e: KeyboardEvent) => void>(() => {});
    onKey.current = (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const key = typedKeys[e.key] ?? e.key;
        if (key === 'Enter') apply();
        else if (key !== '00' && keys.includes(key)) setSum((s) => press(s, key));
        else return;
        // Not also a press of the button that has the focus.
        e.preventDefault();
    };
    useEffect(() => {
        const listen = (e: KeyboardEvent) => onKey.current(e);
        document.addEventListener('keydown', listen);
        return () => document.removeEventListener('keydown', listen);
    }, []);

    // It is opened from a form in a window, so it is outside of it and on top.
    return createPortal(
        <Overlay onDismiss={onClose} layer="z-[60]">
            <div role="dialog" aria-label="Calculator" tabIndex={-1} ref={(el) => { if (el && !el.contains(document.activeElement)) el.focus(); }} className="flex max-h-[95dvh] w-full max-w-sm flex-col rounded-2xl bg-white shadow-xl outline-none">
                <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-3">
                    <CalculatorIcon className="h-5 w-5 shrink-0 text-brand-600" />
                    <div className="min-w-0 flex-1">
                        <h2 className="truncate font-semibold text-gray-900">{product}</h2>
                        {detail && <p className="truncate text-xs text-gray-500">{detail}</p>}
                    </div>
                    <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100"><X className="h-5 w-5" /></button>
                </div>
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
                    <div className="rounded-2xl bg-brand-50 px-4 py-3 text-right" role="status">
                        <p className="flex h-5 justify-end overflow-hidden whitespace-nowrap text-sm tabular-nums text-gray-500">{terms.length > 1 && terms.join(' + ')}</p>
                        <p className="text-4xl font-bold tabular-nums text-brand-800">{formatAmount(total)} <span className="text-lg font-medium text-gray-500">{unit}</span></p>
                        <p className="mt-2 flex justify-between border-t border-brand-200 pt-2 text-sm text-gray-600">
                            Current amount <span className="font-semibold tabular-nums text-brand-700">{sum.current || '0'} {unit}</span>
                        </p>
                    </div>
                    {/* One row, also when empty: the keys must not move under the finger. The newest is first; the rest are to the side. */}
                    <ul
                        onWheel={(e) => { e.currentTarget.scrollLeft += e.deltaY; }}
                        className="flex h-9 gap-1.5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                        {sum.parts.map((p, i) => (
                            <li key={i} className="shrink-0">
                                <button type="button" aria-label={`Remove ${p} ${unit}`} onClick={() => setSum((s) => ({ ...s, parts: s.parts.filter((_, at) => at !== i) }))} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-gray-100 px-3 text-sm tabular-nums text-gray-800 hover:bg-gray-200">
                                    {p} {unit} <X className="h-3.5 w-3.5 text-gray-500" />
                                </button>
                            </li>
                        )).reverse()}
                    </ul>
                    <div className="grid grid-cols-4 gap-2">
                        {keys.map((k) => (
                            <button
                                key={k}
                                type="button"
                                aria-label={k === 'back' ? 'Delete the last digit' : k === 'AC' ? 'Clear' : undefined}
                                onClick={() => setSum((s) => press(s, k))}
                                className={`flex h-13 touch-manipulation select-none items-center justify-center rounded-xl text-lg font-semibold active:brightness-95 ${k === '+' || k === '=' ? 'bg-brand-100 text-brand-700 hover:bg-brand-200' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}
                            >
                                {k === 'back' ? <Delete className="h-5 w-5" /> : k}
                            </button>
                        ))}
                    </div>
                    <button type="button" disabled={total > max} onClick={apply} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 py-3.5 font-semibold text-white hover:brightness-110 disabled:opacity-50">
                        <Check className="h-4 w-4" /> Apply {formatAmount(total)} {unit}
                    </button>
                </div>
            </div>
        </Overlay>,
        document.body,
    );
}
