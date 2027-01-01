import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Overlay } from './Overlay';

export const formInput = 'mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 disabled:bg-gray-50 disabled:text-gray-600';
export const formLabel = 'block text-sm font-medium text-gray-700';

/** The frame of a form in a window: title, fields that scroll, and the buttons. */
export function FormDialog({ title, dirty, canSave, saving, onSave, onClose, saveLabel = 'Save', readOnly = false, wide = false, footer, children }: {
    title: string;
    /** Unsaved input: closing asks first. */
    dirty: boolean;
    canSave: boolean;
    saving: boolean;
    onSave: () => void;
    onClose: () => void;
    saveLabel?: string;
    /** Only for looking: the fields are off and there is nothing to save. */
    readOnly?: boolean;
    wide?: boolean;
    /** At the left of the buttons, e.g. Delete. */
    footer?: ReactNode;
    children: ReactNode;
}) {
    return (
        <Overlay onDismiss={onClose} dirty={dirty && !readOnly} aboveKeyboard>
            <form
                role="dialog"
                aria-label={title}
                className={`flex max-h-[min(90vh,100%)] w-full flex-col rounded-2xl bg-white shadow-xl ${wide ? 'max-w-2xl' : 'max-w-md'}`}
                onSubmit={(e) => { e.preventDefault(); if (canSave && !saving && !readOnly) onSave(); }}
            >
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 className="truncate font-semibold text-gray-900">{title}</h2>
                    <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100">
                        <X className="h-4 w-4" />
                    </button>
                </div>
                {/* A fieldset doesn't scroll by itself, so the box around it does. */}
                <div className="min-h-0 flex-1 overflow-y-auto">
                    <fieldset disabled={readOnly} className="min-w-0 space-y-4 p-5">{children}</fieldset>
                </div>
                <div className="flex items-center gap-2 border-t border-gray-100 px-5 py-4">
                    {footer}
                    <button type="button" onClick={onClose} className="ml-auto rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                        {readOnly ? 'Close' : 'Cancel'}
                    </button>
                    {!readOnly && (
                        <button type="submit" disabled={!canSave || saving} className="rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50">
                            {saving ? 'Saving...' : saveLabel}
                        </button>
                    )}
                </div>
            </form>
        </Overlay>
    );
}
