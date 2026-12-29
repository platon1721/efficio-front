import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Maximize, Minimize, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { cutPicture, drawPicture, fillZoom, keepInFrame, maxZoom, turnPicture, wholePicture, type PictureView } from '../../utils/picture';
import { Overlay } from '../ui';

export interface OpenPicture {
    source: HTMLCanvasElement;
    view: PictureView;
}

const toolButton = 'inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50';

/** Choose what of a picture is kept: drag to move it, zoom with the slider, the wheel or two fingers. */
export function PictureCropper({ picture, onDone, onClose }: {
    picture: OpenPicture;
    onDone: (result: Blob, picture: OpenPicture) => void;
    onClose: () => void;
}) {
    const [{ source, view }, setPicture] = useState(picture);
    const [saving, setSaving] = useState(false);
    const [failed, setFailed] = useState(false);
    const canvas = useRef<HTMLCanvasElement>(null);
    const fingers = useRef(new Map<number, { x: number; y: number }>());

    const change = (next: (now: PictureView) => PictureView) =>
        setPicture((p) => ({ ...p, view: keepInFrame(p.source, next(p.view)) }));

    /** Zooms towards a point, given from the middle of the frame, so that what is under it stays there. */
    const zoomTo = (zoomOf: (now: number) => number, at = { x: 0, y: 0 }) => change((now) => {
        const zoom = Math.min(maxZoom, Math.max(1, zoomOf(now.zoom)));
        const by = zoom / now.zoom;
        return { zoom, x: at.x - (at.x - now.x) * by, y: at.y - (at.y - now.y) * by };
    });

    useEffect(() => {
        if (canvas.current) drawPicture(canvas.current, source, view);
    }, [source, view]);

    // React's own wheel handler can't keep the page behind from scrolling.
    const wheel = useRef<(e: WheelEvent) => void>(() => {});
    wheel.current = (e) => {
        e.preventDefault();
        zoomTo((zoom) => zoom * Math.exp(-e.deltaY / 400), placeOf(e.clientX, e.clientY));
    };
    useEffect(() => {
        const element = canvas.current;
        element?.focus(); // Enter must not press what is behind the window
        const onWheel = (e: WheelEvent) => wheel.current(e);
        element?.addEventListener('wheel', onWheel, { passive: false });
        return () => element?.removeEventListener('wheel', onWheel);
    }, []);

    /** From the middle of the frame, as a part of its side. */
    const placeOf = (clientX: number, clientY: number) => {
        const box = canvas.current!.getBoundingClientRect();
        return { x: (clientX - box.left) / box.width - 0.5, y: (clientY - box.top) / box.height - 0.5 };
    };

    const onMove = (e: PointerEvent) => {
        const before = fingers.current.get(e.pointerId);
        if (!before) return;
        const now = placeOf(e.clientX, e.clientY);
        const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
        fingers.current.set(e.pointerId, now);
        if (!other) {
            change((v) => ({ ...v, x: v.x + now.x - before.x, y: v.y + now.y - before.y }));
            return;
        }
        const apart = (p: { x: number; y: number }) => Math.hypot(p.x - other.x, p.y - other.y);
        if (apart(before) > 0) zoomTo((zoom) => (zoom * apart(now)) / apart(before), { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 });
    };
    const onLift = (e: PointerEvent) => { fingers.current.delete(e.pointerId); };

    const done = async () => {
        setSaving(true);
        try {
            onDone(await cutPicture(source, view), { source, view });
        } catch {
            setSaving(false);
            setFailed(true);
        }
    };

    const steps: Record<string, [number, number]> = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] };

    // Outside the product's form, so that Enter here doesn't save the product.
    return createPortal(
        <Overlay onDismiss={onClose} layer="z-[60]">
            <div role="dialog" aria-label="Adjust picture" className="flex max-h-[95vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <h2 className="font-semibold text-gray-900">Adjust picture</h2>
                    <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-gray-400 hover:bg-gray-100"><X className="h-4 w-4" /></button>
                </div>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                    <canvas
                        ref={canvas}
                        width={800}
                        height={800}
                        role="img"
                        aria-label="What is kept of the picture. Drag it, or move it with the arrow keys."
                        tabIndex={0}
                        onPointerDown={(e) => {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            fingers.current.set(e.pointerId, placeOf(e.clientX, e.clientY));
                        }}
                        onPointerMove={onMove}
                        onPointerUp={onLift}
                        onPointerCancel={onLift}
                        onKeyDown={(e) => {
                            const step = steps[e.key];
                            if (!step) return;
                            e.preventDefault();
                            change((v) => ({ ...v, x: v.x + step[0], y: v.y + step[1] }));
                        }}
                        className="mx-auto block aspect-square w-full max-w-[min(20rem,45vh)] cursor-move touch-none rounded-xl border border-gray-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
                    />
                    <div className="flex items-center gap-3 text-gray-500">
                        <ZoomOut className="h-4 w-4 shrink-0" />
                        {/* Even steps to the eye: each is so many percent more, not so much more. */}
                        <input
                            type="range"
                            aria-label="Zoom"
                            min={0}
                            max={1}
                            step={0.005}
                            value={Math.log(view.zoom) / Math.log(maxZoom)}
                            onChange={(e) => { const to = maxZoom ** Number(e.target.value); zoomTo(() => to); }}
                            className="min-w-0 flex-1 accent-brand-600"
                        />
                        <ZoomIn className="h-4 w-4 shrink-0" />
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                        <button type="button" onClick={() => change(() => wholePicture)} className={toolButton}><Minimize className="h-4 w-4" /> Whole picture</button>
                        <button type="button" onClick={() => change(() => ({ ...wholePicture, zoom: fillZoom(source) }))} className={toolButton}><Maximize className="h-4 w-4" /> Fill</button>
                        <button type="button" onClick={() => setPicture((p) => ({ source: turnPicture(p.source), view: wholePicture }))} className={toolButton}><RotateCw className="h-4 w-4" /> Rotate</button>
                    </div>
                    {failed && <p role="alert" className="text-center text-sm text-red-600">The picture couldn't be cut. Try another one.</p>}
                </div>
                <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                    <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
                    <button type="button" disabled={saving} onClick={() => void done()} className="rounded-lg bg-brand-gradient px-3 py-2 text-sm font-medium text-white hover:brightness-110 disabled:opacity-50">Use picture</button>
                </div>
            </div>
        </Overlay>,
        document.body,
    );
}
