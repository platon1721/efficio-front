import { useEffect, useRef, type ReactNode } from 'react';

// Open overlays, oldest first. Escape only closes the one on top, so a dialog
// opened from a detail window doesn't take the window down with it.
const stack: symbol[] = [];

/**
 * Dimmed backdrop for every modal. A click outside the window or Escape closes
 * it; when the window holds unsaved input (dirty), it asks first.
 */
export function Overlay({
    onDismiss, dirty = false, layer = 'z-50', children,
}: {
    onDismiss: () => void;
    dirty?: boolean;
    /** z-index class; dialogs opened on top of another window use z-[60]. */
    layer?: string;
    children: ReactNode;
}) {
    const id = useRef(Symbol('overlay'));
    const pressedOnBackdrop = useRef(false);
    // Keep the latest values for the Escape handler without re-registering.
    const latest = useRef({ onDismiss, dirty });
    latest.current = { onDismiss, dirty };

    const dismiss = () => {
        if (latest.current.dirty && !confirm('Discard your changes?')) return;
        latest.current.onDismiss();
    };

    useEffect(() => {
        const me = id.current;
        stack.push(me);
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && stack[stack.length - 1] === me) {
                e.stopPropagation();
                dismiss();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            stack.splice(stack.indexOf(me), 1);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div
            // m-0: a page's spacing between blocks must not shrink the backdrop.
            className={`fixed inset-0 m-0! ${layer} flex items-center justify-center bg-black/30 p-4`}
            // Only a press that starts AND ends on the backdrop closes: selecting
            // text in the window and releasing outside must not.
            onMouseDown={(e) => { pressedOnBackdrop.current = e.target === e.currentTarget; }}
            onClick={(e) => {
                if (pressedOnBackdrop.current && e.target === e.currentTarget) dismiss();
                pressedOnBackdrop.current = false;
            }}
        >
            {children}
        </div>
    );
}
