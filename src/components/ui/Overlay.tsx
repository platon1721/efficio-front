import { useEffect, useRef, useState, type ReactNode } from 'react';

// Open overlays, oldest first. Escape only closes the one on top, so a dialog
// opened from a detail window doesn't take the window down with it.
const stack: symbol[] = [];

/** The part of the page a phone's keyboard leaves free, or null when it isn't open. */
function useFreeSpace(on: boolean) {
    const [space, setSpace] = useState<{ top: number; height: number } | null>(null);
    useEffect(() => {
        const visible = window.visualViewport;
        if (!on || !visible) return;
        const fit = () => {
            // Zooming in makes it smaller as well; then nothing has to move.
            const covered = visible.scale < 1.01 && document.documentElement.clientHeight - visible.height > 120;
            setSpace(covered ? { top: visible.offsetTop, height: visible.height } : null);
        };
        fit();
        visible.addEventListener('resize', fit);
        visible.addEventListener('scroll', fit);
        return () => {
            visible.removeEventListener('resize', fit);
            visible.removeEventListener('scroll', fit);
        };
    }, [on]);
    return space;
}

/**
 * Dimmed backdrop for every modal. A click outside the window or Escape closes
 * it; when the window holds unsaved input (dirty), it asks first.
 */
export function Overlay({
    onDismiss, dirty = false, layer = 'z-50', aboveKeyboard = false, children,
}: {
    onDismiss: () => void;
    dirty?: boolean;
    /** z-index class; dialogs opened on top of another window use z-[60]. */
    layer?: string;
    /** Keeps the window in the space above a phone's keyboard. The window has to fit its height (max-h of 100%). */
    aboveKeyboard?: boolean;
    children: ReactNode;
}) {
    const id = useRef(Symbol('overlay'));
    const pressedOnBackdrop = useRef(false);
    const backdrop = useRef<HTMLDivElement>(null);
    const space = useFreeSpace(aboveKeyboard);
    const height = space?.height;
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

    // The window got lower; the field being typed in must stay in view.
    useEffect(() => {
        if (height && backdrop.current?.contains(document.activeElement)) document.activeElement?.scrollIntoView({ block: 'nearest' });
    }, [height]);

    return (
        <div
            ref={backdrop}
            style={space ? { top: space.top, height: space.height, bottom: 'auto' } : undefined}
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
