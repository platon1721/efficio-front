import type { Product, ProductComponent, ProductType, Unit } from '../../types/api';
import { formatAmount } from '../../utils/numbers';

export const byId = <T extends { id: string }>(items: T[]) => new Map(items.map((i) => [i.id, i]));

/** Units an amount of the product can be given in; the first is the usual one. Mirrors Measures.cs in the backend. */
export function unitsFor(product: Product, units: Unit[]): Unit[] {
    const content = units.find((u) => u.id === product.contentUnitId);
    const own = units.find((u) => u.id === product.unitId);
    const usual = content ?? own;
    return units
        .filter((u) => u.dimension === own?.dimension || u.dimension === content?.dimension)
        .sort((a, b) => Number(b.id === usual?.id) - Number(a.id === usual?.id));
}

/** Everything in the recipe together, e.g. "6 cl" or "6 cl + 1 pcs". */
export function recipeTotal(components: ProductComponent[], units: Unit[]): string {
    const known = byId(units);
    const totals = new Map<Unit['dimension'], { base: number; unit: Unit }>();
    for (const line of components) {
        const unit = known.get(line.unitId);
        if (!unit) continue;
        const current = totals.get(unit.dimension);
        totals.set(unit.dimension, { base: (current?.base ?? 0) + line.quantity * unit.factor, unit: current?.unit ?? unit });
    }
    return ['Volume', 'Mass', 'Count']
        .flatMap((d) => totals.get(d as Unit['dimension']) ?? [])
        .map(({ base, unit }) => `${formatAmount(base / unit.factor)} ${unit.symbol}`)
        .join(' + ');
}

export interface TypeNode {
    type: ProductType;
    depth: number;
    /** With the types it is in: "Drinks › Alcohol › Beer". */
    path: string;
}

/** Types as a flat list, each followed by those inside it. */
export function typeTree(types: ProductType[]): TypeNode[] {
    const visit = (parentId: string | null, depth: number, prefix: string): TypeNode[] =>
        types
            .filter((t) => (t.parentTypeId ?? null) === parentId)
            .sort((a, b) => a.name.localeCompare(b.name))
            .flatMap((type) => {
                const path = prefix + type.name;
                return [{ type, depth, path }, ...visit(type.id, depth + 1, `${path} › `)];
            });
    return visit(null, 0, '');
}

/** The type and everything inside it. */
export function withInnerTypes(types: ProductType[], id: string): Set<string> {
    const found = new Set([id]);
    // A set also visits what is added to it on the way.
    for (const current of found) types.filter((t) => t.parentTypeId === current).forEach((t) => found.add(t.id));
    return found;
}
