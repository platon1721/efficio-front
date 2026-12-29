import type { Warehouse } from '../../types/api';

export interface WarehouseNode {
    warehouse: Warehouse;
    /** Warehouses inside this one. */
    inside: WarehouseNode[];
}

/** A department with the warehouses that belong to it. */
export interface OwnerGroup {
    id: string;
    name: string;
    roots: WarehouseNode[];
    /** All of them, those inside others too. */
    count: number;
}

export const countNodes = (nodes: WarehouseNode[]): number => nodes.reduce((sum, n) => sum + 1 + countNodes(n.inside), 0);

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);

/** Warehouses as trees, by the department each tree belongs to. */
export function groupByOwner(warehouses: Warehouse[]): OwnerGroup[] {
    const ids = new Set(warehouses.map((w) => w.id));
    const build = (warehouse: Warehouse): WarehouseNode => ({
        warehouse,
        inside: warehouses.filter((w) => w.parentId === warehouse.id).sort(byName).map(build),
    });

    const groups = new Map<string, OwnerGroup>();
    for (const warehouse of [...warehouses].sort(byName)) {
        if (warehouse.parentId && ids.has(warehouse.parentId)) continue; // comes with the one it is in
        const id = warehouse.parentId ?? 'none';
        const group = groups.get(id) ?? { id, name: warehouse.parentName ?? 'Other', roots: [], count: 0 };
        group.roots.push(build(warehouse));
        groups.set(id, group);
    }
    return [...groups.values()].map((g) => ({ ...g, count: countNodes(g.roots) })).sort(byName);
}

/** Keeps what matches, and what it is in, so a found warehouse never loses its place. */
export function filterNodes(nodes: WarehouseNode[], matches: (w: Warehouse) => boolean): WarehouseNode[] {
    return nodes.flatMap((node) => {
        if (matches(node.warehouse)) return [node];
        const inside = filterNodes(node.inside, matches);
        return inside.length > 0 ? [{ ...node, inside }] : [];
    });
}
