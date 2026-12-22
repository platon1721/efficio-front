import { X } from 'lucide-react';

export interface PersonOption {
    id: string;
    name: string;
}

/**
 * Pick several people: chips for the chosen ones, a dropdown for the rest.
 * Options that are disabled (e.g. the reviewer) are left out of the dropdown.
 */
export function PeoplePicker({
    options, value, onChange, exclude = [], placeholder = 'Add a person…', disabled,
}: {
    options: PersonOption[];
    value: string[];
    onChange: (ids: string[]) => void;
    exclude?: string[];
    placeholder?: string;
    disabled?: boolean;
}) {
    const chosen = value.map((id) => options.find((o) => o.id === id) ?? { id, name: 'Unknown' });
    const available = options.filter((o) => !value.includes(o.id) && !exclude.includes(o.id));

    return (
        <div className="space-y-2">
            {chosen.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {chosen.map((p) => (
                        <span key={p.id} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 py-0.5 pl-2.5 pr-1 text-xs font-medium text-emerald-700">
                            {p.name}
                            {!disabled && (
                                <button type="button" onClick={() => onChange(value.filter((v) => v !== p.id))} className="rounded-full p-0.5 hover:bg-emerald-100">
                                    <X className="h-3 w-3" />
                                </button>
                            )}
                        </span>
                    ))}
                </div>
            )}
            {!disabled && (
                <select
                    value=""
                    onChange={(e) => e.target.value && onChange([...value, e.target.value])}
                    disabled={available.length === 0}
                    className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-600 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:bg-gray-50"
                >
                    <option value="">{available.length === 0 ? 'No one else to add' : placeholder}</option>
                    {available.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
            )}
        </div>
    );
}
