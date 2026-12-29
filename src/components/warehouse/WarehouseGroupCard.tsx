import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ChevronDown, Warehouse as WarehouseIcon } from 'lucide-react';
import type { Warehouse } from '../../types/api';
import { countNodes, type OwnerGroup, type WarehouseNode } from './warehouseTree';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** One department with its warehouses, each with those inside it. */
export function WarehouseGroupCard({ group, expandAll }: { group: OwnerGroup; expandAll: boolean }) {
    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-4">
            <div className="flex items-center gap-3 px-2 pb-4 pt-1">
                <Building2 className="h-6 w-6 shrink-0 text-gray-400" />
                <h2 className="min-w-0 flex-1 truncate text-lg font-bold text-gray-900">{group.name}</h2>
                <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">{plural(group.count, 'warehouse')}</span>
            </div>
            <div className="space-y-3">
                {group.roots.map((node) => <RootWarehouse key={node.warehouse.id} node={node} expandAll={expandAll} />)}
            </div>
        </section>
    );
}

function RootWarehouse({ node: { warehouse, inside }, expandAll }: { node: WarehouseNode; expandAll: boolean }) {
    const [closed, setClosed] = useState(false);
    const open = expandAll || !closed;
    const parts = countNodes(inside);

    return (
        <div>
            <div className="flex items-center gap-3 rounded-xl bg-brand-50/70 p-3">
                <WarehouseBadge large />
                <Names warehouse={warehouse} detail={[warehouse.description, parts > 0 && plural(parts, 'sub-warehouse')].filter(Boolean).join(' · ')} strong />
                <OpenLink warehouse={warehouse} />
                {parts > 0 && (
                    <button
                        aria-label={`${open ? 'Hide' : 'Show'} what is in ${warehouse.name}`}
                        aria-expanded={open}
                        disabled={expandAll}
                        onClick={() => setClosed(!closed)}
                        className="rounded-lg p-1.5 text-gray-500 hover:bg-white disabled:opacity-40"
                    >
                        <ChevronDown className={`h-5 w-5 transition ${open ? '' : '-rotate-90'}`} />
                    </button>
                )}
            </div>
            {open && parts > 0 && <Branches nodes={inside} />}
        </div>
    );
}

/** Warehouses inside another, joined to it by lines. */
function Branches({ nodes }: { nodes: WarehouseNode[] }) {
    return (
        <ul className="ml-5 sm:ml-8">
            {nodes.map(({ warehouse, inside }, index) => {
                const last = index === nodes.length - 1;
                return (
                    <li key={warehouse.id} className="relative pl-6 sm:pl-8">
                        {/* Down to the next one, or only to this one when it is the last. */}
                        <span aria-hidden className={`absolute left-0 top-0 w-px bg-gray-300 ${last ? 'h-5' : 'h-full'}`} />
                        <span aria-hidden className="absolute left-0 top-5 h-3 w-4 rounded-bl-lg border-b border-l border-gray-300 sm:w-6" />
                        <div className={`flex items-center gap-3 py-3 pr-1 ${last ? '' : 'border-b border-gray-100'}`}>
                            <WarehouseBadge />
                            <Names warehouse={warehouse} detail={warehouse.description} />
                            <OpenLink warehouse={warehouse} />
                        </div>
                        {inside.length > 0 && <Branches nodes={inside} />}
                    </li>
                );
            })}
        </ul>
    );
}

export function WarehouseBadge({ large = false }: { large?: boolean }) {
    return (
        <span className={`flex shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ${large ? 'h-11 w-11' : 'h-9 w-9'}`}>
            <WarehouseIcon className={large ? 'h-6 w-6' : 'h-5 w-5'} />
        </span>
    );
}

function Names({ warehouse, detail, strong = false }: { warehouse: Warehouse; detail?: string | null; strong?: boolean }) {
    return (
        <span className="min-w-0 flex-1">
            <span className={`block truncate text-gray-900 ${strong ? 'font-bold' : 'font-semibold'}`}>{warehouse.name}</span>
            {detail && <span className="block truncate text-sm text-gray-500" title={detail}>{detail}</span>}
        </span>
    );
}

function OpenLink({ warehouse }: { warehouse: Warehouse }) {
    return (
        <Link
            to={`/warehouse/${warehouse.id}`}
            aria-label={`${warehouse.canManage ? 'Manage' : 'Open'} ${warehouse.name}`}
            className="shrink-0 rounded-lg border border-gray-300 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-900 shadow-sm transition hover:border-brand-300 hover:text-brand-700"
        >
            {warehouse.canManage ? 'Manage' : 'Open'}
        </Link>
    );
}
