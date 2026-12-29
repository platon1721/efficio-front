import type { WarehouseItem } from '../../types/api';

/** Between the names in a type's path, as the API writes it: "Wines › White wine". */
export const typeSeparator = ' › ';

/** Products without a type go together under this name. */
export const noType = 'No type';

interface Typed { item: WarehouseItem }

export interface TypeGroup<T extends Typed> {
    name: string;
    /** From the top: what to open to see what is in it. */
    path: string;
    /** Everything in it, its smaller types too. */
    items: T[];
}

const typeOf = ({ item }: Typed) => item.typeName || noType;

const isInType = (item: Typed, path: string) =>
    !path || typeOf(item) === path || typeOf(item).startsWith(path + typeSeparator);

/** The types right under the path, and the products that are in the path itself and in none of them. */
export function openType<T extends Typed>(items: T[], path: string): { groups: TypeGroup<T>[]; items: T[] } {
    const groups = new Map<string, TypeGroup<T>>();
    const here: T[] = [];
    for (const item of items.filter((i) => isInType(i, path))) {
        const rest = path ? typeOf(item).slice(path.length + typeSeparator.length) : typeOf(item);
        if (!rest) { here.push(item); continue; }
        const name = rest.split(typeSeparator)[0];
        const group = groups.get(name) ?? { name, path: path ? path + typeSeparator + name : name, items: [] };
        group.items.push(item);
        groups.set(name, group);
    }
    const sorted = [...groups.values()].sort((a, b) =>
        Number(a.path === noType) - Number(b.path === noType) || a.name.localeCompare(b.name));
    return { groups: sorted, items: here };
}
