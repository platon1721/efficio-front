import { useState } from 'react';
import { X } from 'lucide-react';
import { Overlay } from '../ui';
import { toLocalInput, fromLocalInput } from '../../utils/dateTime';

/**
 * Pick a new deadline with an optional or required note. Used to extend or
 * reopen a task, to ask for more time and to approve a request with another date.
 */
export function DeadlineDialog({
    title, description, initial, minimum, noteLabel, notePlaceholder, noteRequired, confirmLabel, busy, onConfirm, onClose,
}: {
    title: string;
    description?: string;
    initial?: string;
    /** The new date must be after this (ISO). */
    minimum?: string;
    noteLabel: string;
    notePlaceholder?: string;
    noteRequired?: boolean;
    confirmLabel: string;
    busy?: boolean;
    onConfirm: (deadlineIso: string, note: string) => void;
    onClose: () => void;
}) {
    const [value, setValue] = useState(toLocalInput(initial));
    const [note, setNote] = useState('');
    const iso = fromLocalInput(value);
    const floor = Math.max(Date.now(), minimum ? new Date(minimum).getTime() : 0);
    const tooEarly = !!iso && new Date(iso).getTime() <= floor;
    const blocked = !iso || tooEarly || (noteRequired && !note.trim());

    return (
        <Overlay onDismiss={onClose} dirty={!!note.trim()} layer="z-[60]">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h3 className="font-semibold text-gray-900">{title}</h3>
                    <button onClick={onClose} aria-label="Close" className="rounded p-1 text-gray-400 hover:bg-gray-100"><X className="h-4 w-4" /></button>
                </div>
                <div className="space-y-4 p-5">
                    {description && <p className="text-sm text-gray-600">{description}</p>}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">New deadline <span className="text-red-500">*</span></label>
                        <input
                            type="datetime-local"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                        />
                        {tooEarly && (
                            <p className="mt-1 text-xs text-red-600">
                                {minimum && new Date(minimum).getTime() > Date.now() ? 'Pick a time after the current deadline.' : 'Pick a time in the future.'}
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            {noteLabel} {noteRequired ? <span className="text-red-500">*</span> : <span className="text-gray-400">(optional)</span>}
                        </label>
                        <textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            rows={3}
                            maxLength={1000}
                            placeholder={notePlaceholder}
                            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                    <button
                        onClick={() => iso && onConfirm(iso, note.trim())}
                        disabled={blocked || busy}
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                        {busy ? 'Saving…' : confirmLabel}
                    </button>
                </div>
            </div>
        </Overlay>
    );
}
