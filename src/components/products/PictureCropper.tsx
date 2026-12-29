import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Expand, RotateCw, Shrink, Undo2, ZoomIn, ZoomOut, type LucideIcon } from 'lucide-react';
import { cropTo, cutPicture, drawPicture, fillZoom, keepInFrame, maxZoom, turnPicture, wholePicture, type PictureView } from '../../utils/picture';
import { cancelButton, PictureWindow, primaryButton } from './PictureWindow';

export interface OpenPicture {
    source: HTMLCanvasElement;
    view: PictureView;
}

interface Point { x: number; y: number }
type Corner = readonly [-1 | 1, -1 | 1];
const corners: { at: Corner; name: string; place: string; cursor: string }[] = [
    { at: [-1, -1], name: 'top left', place: 'left-0 top-0 -translate-x-1/2 -translate-y-1/2', cursor: 'cursor-nwse-resize' },
    { at: [1, -1], name: 'top right', place: 'right-0 top-0 translate-x-1/2 -translate-y-1/2', cursor: 'cursor-nesw-resize' },
    { at: [-1, 1], name: 'bottom left', place: 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2', cursor: 'cursor-nesw-resize' },
    { at: [1, 1], name: 'bottom right', place: 'bottom-0 right-0 translate-x-1/2 translate-y-1/2', cursor: 'cursor-nwse-resize' },
];

const near = (a: number, b: number) => Math.abs(a - b) < 0.001;

/**
 * Choose what of a picture is kept: drag it, zoom with the slider, the wheel or
 * two fingers, or pull a corner in to cut closer.
 */
export function PictureCropper({ picture, onDone, onBack, onClose }: {
    picture: OpenPicture;
    onDone: (result: Blob, picture: OpenPicture) => void;
    /** To choose another picture. */
    onBack: () => void;
    onClose: () => void;
}) {
    const [{ source, view }, setPicture] = useState(picture);
    const [saving, setSaving] = useState(false);
    const [failed, setFailed] = useState(false);
    const canvas = useRef<HTMLCanvasElement>(null);
    const fingers = useRef(new Map<number, Point>());
    /** The smaller square while a corner is being pulled. */
    const [pulled, setPulled] = useState<{ corner: Corner; side: number } | null>(null);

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
        const apart = (p: Point) => Math.hypot(p.x - other.x, p.y - other.y);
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

    // The opposite corner stays where it is.
    const square = pulled && { side: pulled.side, x: (-pulled.corner[0] * (1 - pulled.side)) / 2, y: (-pulled.corner[1] * (1 - pulled.side)) / 2 };
    const { side, x, y } = square ?? { side: 1, x: 0, y: 0 };
    const frame = {
        width: `${side * 100}%`, height: `${side * 100}%`,
        left: `${(0.5 + x - side / 2) * 100}%`, top: `${(0.5 + y - side / 2) * 100}%`,
    };
    const pull = (corner: Corner, e: PointerEvent) => {
        const at = placeOf(e.clientX, e.clientY);
        const reach = Math.max(at.x * corner[0], at.y * corner[1]) + 0.5;
        setPulled({ corner, side: Math.min(1, Math.max(0.1, view.zoom / maxZoom, reach)) });
    };
    const letGo = () => {
        if (square) change((now) => cropTo(now, square));
        setPulled(null);
    };

    const centered = near(view.x, 0) && near(view.y, 0);
    const fill = fillZoom(source);
    const isWhole = near(view.zoom, 1) && centered;
    const zoomed = Math.log(view.zoom) / Math.log(maxZoom);

    return (
        <PictureWindow
            title="Adjust picture"
            onClose={onClose}
            footer={
                <>
                    <button type="button" onClick={onBack} className={`${cancelButton} mr-auto`}>Back</button>
                    <button type="button" onClick={onClose} className={cancelButton}>Cancel</button>
                    <button type="button" disabled={saving} onClick={() => void done()} className={primaryButton}>Use picture</button>
                </>
            }
        >
            <div className="relative mx-auto aspect-square w-full max-w-[min(20rem,42vh)]">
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
                    // The squares show where the picture is see-through.
                    style={{ background: 'repeating-conic-gradient(#f1f3f7 0% 25%, #fff 0% 50%) 0 0 / 20px 20px' }}
                    className="block h-full w-full cursor-move touch-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
                />
                {/* What is about to be cut off is faded. */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    {square && <div className="absolute" style={{ ...frame, boxShadow: '0 0 0 2000px rgb(255 255 255 / 0.7)' }} />}
                </div>
                <div className="pointer-events-none absolute border-2 border-brand-600" style={frame}>
                    {corners.map((c) => (
                        <span
                            key={c.name}
                            data-corner={c.name}
                            title="Pull in to cut closer"
                            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setPulled({ corner: c.at, side: 1 }); }}
                            onPointerMove={(e) => { if (pulled?.corner === c.at) pull(c.at, e); }}
                            onPointerUp={letGo}
                            onPointerCancel={() => setPulled(null)}
                            className={`pointer-events-auto absolute z-10 flex h-8 w-8 touch-none items-center justify-center ${c.place} ${c.cursor}`}
                        >
                            <span className="h-3.5 w-3.5 rounded-[3px] border-2 border-brand-600 bg-white" />
                        </span>
                    ))}
                </div>
            </div>
            <p className="text-center text-xs text-gray-500">Drag to reposition, pull a corner to cut closer</p>
            <div className="flex items-center gap-3 text-gray-500">
                <button type="button" aria-label="Zoom out" onClick={() => zoomTo((zoom) => zoom / 1.2)} className="rounded-lg p-1 hover:bg-gray-100"><ZoomOut className="h-5 w-5" /></button>
                {/* Even steps to the eye: each is so many percent more, not so much more. */}
                <input
                    type="range"
                    aria-label="Zoom"
                    min={0}
                    max={1}
                    step={0.005}
                    value={zoomed}
                    onChange={(e) => { const to = maxZoom ** Number(e.target.value); zoomTo(() => to); }}
                    className="min-w-0 flex-1 accent-brand-600"
                />
                <button type="button" aria-label="Zoom in" onClick={() => zoomTo((zoom) => zoom * 1.2)} className="rounded-lg p-1 hover:bg-gray-100"><ZoomIn className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Tool icon={Shrink} on={isWhole} onClick={() => change(() => wholePicture)}>Fit</Tool>
                <Tool icon={Expand} on={!isWhole && near(view.zoom, fill) && centered} onClick={() => change(() => ({ ...wholePicture, zoom: fill }))}>Fill</Tool>
                <Tool icon={RotateCw} onClick={() => setPicture((p) => ({ source: turnPicture(p.source), view: wholePicture }))}>Rotate</Tool>
                <Tool icon={Undo2} onClick={() => setPicture(picture)}>Reset</Tool>
            </div>
            {failed && <p role="alert" className="text-center text-sm text-red-600">The picture couldn't be cut. Try another one.</p>}
        </PictureWindow>
    );
}

function Tool({ icon: Icon, on, onClick, children }: { icon: LucideIcon; on?: boolean; onClick: () => void; children: string }) {
    return (
        <button
            type="button"
            aria-pressed={on}
            onClick={onClick}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-sm font-medium ${on ? 'border-brand-300 bg-brand-100 text-brand-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
        >
            <Icon className="h-4 w-4" /> {children}
        </button>
    );
}
