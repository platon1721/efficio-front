import type { ReactNode } from 'react';
import { X } from 'lucide-react';

export const cancelButton = 'rounded-lg border border-gray-300 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50';
export const primaryButton = 'rounded-lg bg-brand-gradient px-3.5 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50';

/** The frame of each step of adding a picture. */
export function PictureWindow({ title, onClose, footer, children }: { title: string; onClose: () => void; footer: ReactNode; children: ReactNode }) {
    return (
        <div role="dialog" aria-label={title} className="flex max-h-[95vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                <h2 className="font-semibold text-gray-900">{title}</h2>
                <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-5">{children}</div>
            <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">{footer}</div>
        </div>
    );
}
