import { useState } from 'react';
import { Plus, X } from 'lucide-react';

/** Free tags: type and press Enter. `onTyping` tells the form about text not added yet. */
export function TagInput({ tags, onChange, onTyping }: {
    tags: string[];
    onChange: (tags: string[]) => void;
    onTyping?: (text: string) => void;
}) {
    const [text, setText] = useState('');

    const type = (value: string) => { setText(value); onTyping?.(value); };
    const add = () => {
        const tag = text.trim();
        if (tag && !tags.includes(tag)) onChange([...tags, tag]);
        type('');
    };

    return (
        <div>
            <label className="block text-sm font-medium text-gray-700">
                Tags <span className="text-gray-400">(optional)</span>
            </label>
            <div className="mt-1.5 flex gap-2">
                <input
                    aria-label="New tag"
                    value={text}
                    onChange={(e) => type(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
                    placeholder="e.g. lane 2, jam…"
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                />
                <button type="button" onClick={add} className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50">
                    <Plus className="h-4 w-4" /> Add
                </button>
            </div>
            {tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                    {tags.map((t) => (
                        <span key={t} className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                            {t}
                            <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(tags.filter((x) => x !== t))} className="text-gray-400 hover:text-gray-600">
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}
