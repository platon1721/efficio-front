import type { Product } from '../../types/api';
import { matchesName } from './packages';

/** Where a scanned barcode goes on a product that is there already. */
export type BarcodePlace = 'own' | 'variant' | 'package';

/** Existing products by the name being typed, so that one isn't added twice. With a barcode at hand, those without one come first. */
export function SameProducts({ name, barcode, products, onUse }: {
    name: string;
    barcode: string;
    products: Product[];
    onUse: (product: Product, place?: BarcodePlace) => void;
}) {
    const q = name.trim().toLowerCase();
    if (q.length < 2) return null;
    const found = products
        .filter((p) => matchesName(p, q))
        .sort((a, b) => (barcode ? Number(!!a.barcode) - Number(!!b.barcode) : 0) || a.name.localeCompare(b.name))
        .slice(0, 5);
    if (found.length === 0) return null;

    return (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-2">
            <p className="px-2 pb-1 text-xs font-medium text-amber-900">{barcode ? 'Is it one of these? The barcode is added to it.' : 'You already have'}</p>
            <ul>
                {found.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2 py-1.5 text-sm">
                        <span className="min-w-0 break-words font-medium text-gray-900">
                            {p.name}{!p.isActive && <span className="font-normal text-gray-500"> (not in use)</span>}
                        </span>
                        <span className="flex shrink-0 gap-1.5">
                            {!barcode ? <Use onClick={() => onUse(p)}>Open</Use>
                                : !p.barcode && !p.packages.some((k) => k.isVariant) ? <Use onClick={() => onUse(p, 'own')}>Add barcode</Use> : (
                                    <>
                                        <Use onClick={() => onUse(p, 'variant')}>New variant</Use>
                                        <Use onClick={() => onUse(p, 'package')}>New package</Use>
                                    </>
                                )}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function Use({ onClick, children }: { onClick: () => void; children: string }) {
    return (
        <button type="button" onClick={onClick} className="rounded-lg border border-brand-200 bg-white px-2.5 py-1 font-medium text-brand-700 hover:bg-brand-50">{children}</button>
    );
}
