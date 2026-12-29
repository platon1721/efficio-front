import type { Product } from '../../types/api';

/** Existing products by the name being typed, so that one isn't added twice. With a barcode at hand, those without one come first. */
export function SameProducts({ name, barcode, products, onUse }: {
    name: string;
    barcode: string;
    products: Product[];
    onUse: (product: Product) => void;
}) {
    const q = name.trim().toLowerCase();
    if (q.length < 2) return null;
    const found = products
        .filter((p) => p.name.toLowerCase().includes(q))
        .sort((a, b) => (barcode ? Number(!!a.barcode) - Number(!!b.barcode) : 0) || a.name.localeCompare(b.name))
        .slice(0, 5);
    if (found.length === 0) return null;

    return (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-2">
            <p className="px-2 pb-1 text-xs font-medium text-amber-900">{barcode ? 'Is it one of these? The barcode is added to it.' : 'You already have'}</p>
            <ul>
                {found.map((p) => (
                    <li key={p.id}>
                        <button type="button" onClick={() => onUse(p)} className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-amber-100 focus-visible:bg-amber-100 focus-visible:outline-none">
                            <span className="min-w-0 break-words font-medium text-gray-900">
                                {p.name}{!p.isActive && <span className="font-normal text-gray-500"> (not in use)</span>}
                            </span>
                            <span className="shrink-0 font-medium text-brand-700">{!barcode ? 'Open' : p.barcode ? 'Add as a package' : 'Add barcode'}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
