import { PackagePlus, Trash2 } from 'lucide-react';
import { formInput } from '../ui';
import { newPackage, sameName, type PackageLine } from './packages';

/** What the product also comes in, so a delivery or a count can be given in cases as well as bottles. */
export function PackageEditor({ lines, onChange, unitSymbol }: {
    lines: PackageLine[];
    onChange: (lines: PackageLine[]) => void;
    /** What the product is counted in. */
    unitSymbol: string;
}) {
    const change = (key: string, part: Partial<PackageLine>) => onChange(lines.map((l) => (l.key === key ? { ...l, ...part } : l)));
    const add = () => onChange([...lines, newPackage(lines.some((l) => sameName(l.name, 'Case')) ? '' : 'Case')]);

    return (
        <div className="rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <p className="text-sm font-medium text-gray-700">Packages <span className="font-normal text-gray-400">(optional)</span></p>
                    <p className="text-xs text-gray-500">If it also comes in cases: count cases and single ones together.</p>
                </div>
                <button type="button" onClick={add} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    <PackagePlus className="h-4 w-4" /> Add
                </button>
            </div>

            {lines.length > 0 && (
                <ul className="mt-3 space-y-3">
                    {lines.map((line) => {
                        const name = line.name.trim() || 'package';
                        return (
                            <li key={line.key} className="flex flex-wrap items-center gap-2">
                                <input
                                    aria-label="Package name"
                                    maxLength={64}
                                    placeholder="e.g. Case"
                                    value={line.name}
                                    onChange={(e) => change(line.key, { name: e.target.value })}
                                    className={`${formInput} mt-0! w-28!`}
                                />
                                <span className="text-sm text-gray-500">=</span>
                                <input
                                    inputMode="decimal"
                                    aria-label={`How much is in one ${name}`}
                                    placeholder="24"
                                    value={line.amount}
                                    onChange={(e) => change(line.key, { amount: e.target.value })}
                                    className={`${formInput} mt-0! w-20! text-right`}
                                />
                                <span className="text-sm text-gray-500">{unitSymbol}</span>
                                <input
                                    aria-label={`Barcode of the ${name}`}
                                    maxLength={32}
                                    placeholder="Its barcode (optional)"
                                    value={line.barcode}
                                    onChange={(e) => change(line.key, { barcode: e.target.value })}
                                    className={`${formInput} mt-0! w-auto! min-w-40 flex-1`}
                                />
                                <button type="button" aria-label={`Remove ${name}`} onClick={() => onChange(lines.filter((l) => l.key !== line.key))} className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600">
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
