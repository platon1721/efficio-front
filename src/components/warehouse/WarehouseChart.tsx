import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import type { OwnerGroup, WarehouseNode } from './warehouseTree';
import { WarehouseBadge } from './WarehouseGroupCard';

/** The same warehouses drawn as a chart from the company down. Scrolls sideways when it is wide. */
export function WarehouseChart({ companyName, groups }: { companyName: string; groups: OwnerGroup[] }) {
    return (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white p-6">
            <div className="mx-auto w-max">
                <Branch
                    node={<Box icon={<Building2 className="h-5 w-5 text-brand-600" />} name={companyName} />}
                    below={groups.map((g) => (
                        <Branch
                            key={g.id}
                            node={<Box icon={<Building2 className="h-5 w-5 text-gray-400" />} name={g.name} />}
                            below={g.roots.map((n) => <WarehouseBranch key={n.warehouse.id} node={n} />)}
                        />
                    ))}
                />
            </div>
        </div>
    );
}

function WarehouseBranch({ node: { warehouse, inside } }: { node: WarehouseNode }) {
    return (
        <Branch
            node={(
                <Link to={`/warehouse/${warehouse.id}`} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
                    <Box icon={<WarehouseBadge />} name={warehouse.name} link />
                </Link>
            )}
            below={inside.map((n) => <WarehouseBranch key={n.warehouse.id} node={n} />)}
        />
    );
}

function Box({ icon, name, link = false }: { icon: ReactNode; name: string; link?: boolean }) {
    return (
        <span className={`flex w-44 items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-900 shadow-sm ${link ? 'transition hover:border-brand-300 hover:text-brand-700' : ''}`}>
            <span className="shrink-0">{icon}</span>
            <span className="min-w-0 truncate" title={name}>{name}</span>
        </span>
    );
}

/** A box with others below it: a line down, across them, and down to each. */
function Branch({ node, below }: { node: ReactNode; below: ReactNode[] }) {
    return (
        <div className="flex flex-col items-center">
            {node}
            {below.length > 0 && (
                <>
                    <span aria-hidden className="h-5 w-px bg-gray-300" />
                    <div className="flex">
                        {below.map((child, index) => (
                            <div key={index} className="relative flex flex-col items-center px-3">
                                {/* The line across stops in the middle of the first and the last one. */}
                                {below.length > 1 && (
                                    <span aria-hidden className={`absolute top-0 h-px bg-gray-300 ${index === 0 ? 'left-1/2 right-0' : index === below.length - 1 ? 'left-0 right-1/2' : 'inset-x-0'}`} />
                                )}
                                <span aria-hidden className="h-5 w-px bg-gray-300" />
                                {child}
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
