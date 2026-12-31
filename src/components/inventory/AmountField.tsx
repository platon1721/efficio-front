import { useState } from 'react';
import { Calculator as CalculatorIcon, Minus, Plus, type LucideIcon } from 'lucide-react';
import { formatAmount, parseAmount } from '../../utils/numbers';
import { Calculator } from './Calculator';

/** A row for one amount. Things counted one by one have − and +, the main unit has a calculator. */
export function AmountField({ title, hint, icon: Icon, unit, product, detail, value, wrong, autoFocus, onChange }: {
    title: string;
    hint?: string;
    icon: LucideIcon;
    /** The main unit: measured or added up. Without it the field counts whole ones. */
    unit?: string;
    product: string;
    detail?: string;
    value: string;
    wrong: boolean;
    autoFocus: boolean;
    onChange: (value: string) => void;
}) {
    const [calculating, setCalculating] = useState(false);
    const amount = parseAmount(value) ?? 0;
    const set = (next: number) => onChange(next > 0 ? formatAmount(next) : '');

    const input = (
        <input
            aria-label={hint ? `${title}, ${hint}` : title}
            inputMode="decimal"
            autoFocus={autoFocus}
            placeholder="0"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={wrong}
            className="h-11 w-full min-w-0 bg-transparent px-3 text-lg tabular-nums outline-none"
        />
    );
    const button = 'flex h-11 w-13 shrink-0 touch-manipulation items-center justify-center text-gray-700 hover:bg-gray-100 active:bg-gray-200 disabled:text-gray-300 disabled:hover:bg-transparent';

    return (
        <div className="gap-4 sm:flex sm:items-center">
            <div className="mb-1.5 flex min-w-0 flex-1 items-center gap-2.5 sm:mb-0">
                <Icon className="h-5 w-5 shrink-0 text-gray-500" />
                <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-gray-900">{title}</p>
                    {hint && <p className="text-xs text-gray-500">{hint}</p>}
                </div>
            </div>
            <div className={`flex items-center overflow-hidden rounded-xl border bg-white focus-within:ring-4 focus-within:ring-brand-100 sm:w-52 sm:shrink-0 ${wrong ? 'border-red-400' : 'border-gray-300 focus-within:border-brand-500'}`}>
                {unit ? (
                    <>
                        {input}
                        <span className="shrink-0 pr-3 text-sm text-gray-500">{unit}</span>
                        <button type="button" aria-label={`Calculator for ${title}`} title="Calculator" onClick={() => setCalculating(true)} className={`${button} border-l border-gray-200 text-brand-600!`}>
                            <CalculatorIcon className="h-5 w-5" />
                        </button>
                    </>
                ) : (
                    <>
                        <button type="button" aria-label={`One less: ${title}`} disabled={amount === 0} onClick={() => set(amount - 1)} className={`${button} border-r border-gray-200`}><Minus className="h-5 w-5" /></button>
                        <div className="min-w-0 flex-1 *:text-center">{input}</div>
                        <button type="button" aria-label={`One more: ${title}`} onClick={() => set(amount + 1)} className={`${button} border-l border-gray-200`}><Plus className="h-5 w-5" /></button>
                    </>
                )}
            </div>
            {calculating && unit && (
                <Calculator product={product} detail={detail} unit={unit} value={amount} onApply={(total) => { set(total); setCalculating(false); }} onClose={() => setCalculating(false)} />
            )}
        </div>
    );
}
