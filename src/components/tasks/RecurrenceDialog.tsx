import { useState } from 'react';
import { Repeat, X } from 'lucide-react';
import { Overlay } from '../ui';
import type { Recurrence } from '../../types/api';
import { RecurrenceEditor } from './RecurrenceEditor';
import { recurrenceProblem } from './recurrence';

/** Change how a repeating task repeats, from this repeat on, or stop it after this one. */
export function RecurrenceDialog({ initial, busy, onSave, onStop, onClose }: {
    initial: Recurrence;
    busy?: boolean;
    onSave: (r: Recurrence) => void;
    onStop: () => void;
    onClose: () => void;
}) {
    const [rule, setRule] = useState<Recurrence>(initial);
    const dirty = JSON.stringify(rule) !== JSON.stringify(initial);
    return (
        <Overlay onDismiss={onClose} dirty={dirty} layer="z-[60]">
            <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h3 className="flex items-center gap-2 font-semibold text-gray-900"><Repeat className="h-4 w-4 text-brand-600" /> Repeat</h3>
                    <button onClick={onClose} aria-label="Close" className="rounded p-1 text-gray-400 hover:bg-gray-100"><X className="h-4 w-4" /></button>
                </div>
                <div className="space-y-4 p-5">
                    <RecurrenceEditor value={rule} onChange={setRule} />
                    <p className="text-xs text-gray-500">Applies from this task on. Later repeats nobody has started are recreated; completed and overdue ones stay.</p>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-gray-100 px-5 py-4">
                    <button onClick={onStop} disabled={busy} className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
                        Stop repeating
                    </button>
                    <div className="flex gap-2">
                        <button onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                        <button onClick={() => onSave(rule)} disabled={busy || !dirty || !!recurrenceProblem(rule)}
                            className="rounded-lg bg-brand-gradient px-3.5 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50">
                            Save repeat
                        </button>
                    </div>
                </div>
            </div>
        </Overlay>
    );
}
