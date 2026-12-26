import { useState } from 'react';
import { Repeat, X } from 'lucide-react';
import { Overlay } from '../ui';
import type { RepeatScope } from '../../types/api';

/**
 * Asks how far a change to a repeating task reaches: only this repeat, or this
 * and every later one. Completed and overdue repeats never change.
 */
export function RepeatScopeDialog({ title, action, danger, busy, followingText, onConfirm, onClose }: {
    title: string;
    /** The verb on the button, e.g. "Save" or "Delete". */
    action: string;
    danger?: boolean;
    busy?: boolean;
    /** What "this and following" does here, when it differs from a plain change. */
    followingText?: string;
    onConfirm: (scope: RepeatScope) => void;
    onClose: () => void;
}) {
    const [scope, setScope] = useState<RepeatScope>('this');
    const options: { key: RepeatScope; label: string; text: string }[] = [
        { key: 'this', label: 'This task only', text: 'Other repeats stay as they are.' },
        { key: 'following', label: 'This and following tasks', text: followingText ?? 'Later repeats change too. Completed and overdue ones stay as they are.' },
    ];
    return (
        <Overlay onDismiss={onClose} layer="z-[70]">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h3 className="flex items-center gap-2 font-semibold text-gray-900"><Repeat className="h-4 w-4 text-brand-600" /> {title}</h3>
                    <button onClick={onClose} aria-label="Close" className="rounded p-1 text-gray-400 hover:bg-gray-100"><X className="h-4 w-4" /></button>
                </div>
                <div className="space-y-2 p-5">
                    <p className="text-sm text-gray-600">This is a repeating task.</p>
                    {options.map((o) => (
                        <label key={o.key} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-3.5 py-3 transition ${scope === o.key ? 'border-brand-500 bg-brand-50/40' : 'border-gray-200 hover:border-gray-300'}`}>
                            <input type="radio" name="scope" checked={scope === o.key} onChange={() => setScope(o.key)} className="mt-1 accent-brand-600" />
                            <span>
                                <span className="block text-sm font-semibold text-gray-900">{o.label}</span>
                                <span className="block text-xs text-gray-500">{o.text}</span>
                            </span>
                        </label>
                    ))}
                </div>
                <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                    <button onClick={() => onConfirm(scope)} disabled={busy}
                        className={`rounded-lg px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-50 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-gradient hover:brightness-110'}`}>
                        {busy ? 'Working…' : action}
                    </button>
                </div>
            </div>
        </Overlay>
    );
}
