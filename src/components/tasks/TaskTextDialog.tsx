import { Overlay } from '../ui';
import { useState } from 'react';
import { X } from 'lucide-react';

/**
 * Small confirm dialog with a text box, used for submitting a result (notes),
 * approving (optional comment) and sending back (required reason).
 */
export function TaskTextDialog({
    title, description, label, placeholder, confirmLabel, required, tone = 'emerald', busy, onConfirm, onClose,
}: {
    title: string;
    description?: string;
    label: string;
    placeholder?: string;
    confirmLabel: string;
    required?: boolean;
    tone?: 'emerald' | 'violet' | 'rose';
    busy?: boolean;
    onConfirm: (text: string) => void;
    onClose: () => void;
}) {
    const [text, setText] = useState('');
    const tones = {
        emerald: 'bg-emerald-600 hover:bg-emerald-700',
        violet: 'bg-violet-600 hover:bg-violet-700',
        rose: 'bg-rose-600 hover:bg-rose-700',
    };
    const blocked = required && !text.trim();

    return (
        <Overlay onDismiss={onClose} dirty={text.trim() !== ''} layer="z-[60]">
            <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h3 className="font-semibold text-gray-900">{title}</h3>
                    <button onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                        <X className="h-4 w-4" />
                    </button>
                </div>
                <div className="space-y-3 p-5">
                    {description && <p className="text-sm text-gray-600">{description}</p>}
                    <label className="block text-sm font-medium text-gray-700">
                        {label} {required ? <span className="text-red-500">*</span> : <span className="text-gray-400">(optional)</span>}
                    </label>
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        rows={4}
                        maxLength={2000}
                        autoFocus
                        placeholder={placeholder}
                        className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                </div>
                <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button onClick={onClose} className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                        Cancel
                    </button>
                    <button
                        onClick={() => onConfirm(text.trim())}
                        disabled={blocked || busy}
                        className={`rounded-md px-3 py-2 text-sm font-medium text-white disabled:opacity-50 ${tones[tone]}`}
                    >
                        {busy ? 'Saving…' : confirmLabel}
                    </button>
                </div>
            </div>
        </Overlay>
    );
}
