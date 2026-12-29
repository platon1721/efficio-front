import type { Department, DepartmentLink } from '../../types/api';

export interface DepartmentNode {
    department: Department;
    children: DepartmentNode[];
    /** All warehouses of a department, those inside others too. */
    warehouses: number;
}

const byName = (a: Department, b: Department) => a.name.localeCompare(b.name);

function parentsOf(departments: Department[], links: DepartmentLink[]) {
    const known = new Map(departments.map((d) => [d.id, d]));
    const parents = new Map<string, Department>();
    for (const link of links) {
        const parent = known.get(link.parentDepartmentId);
        if (parent && !parents.has(link.childDepartmentId)) parents.set(link.childDepartmentId, parent);
    }
    return parents;
}

/** What a department is in, from the top down, without itself. */
export function pathTo(id: string, departments: Department[], links: DepartmentLink[]): Department[] {
    const parents = parentsOf(departments, links);
    const path: Department[] = [];
    for (let up = parents.get(id); up && up.id !== id && !path.includes(up); up = parents.get(up.id)) path.unshift(up);
    return path;
}

/** Warehouses anywhere under each department or warehouse, short of those of its sub-departments. */
export function countWarehouses(departments: Department[], links: DepartmentLink[]): Map<string, number> {
    const counts = new Map<string, number>();
    for (const warehouse of departments.filter((d) => d.isWarehouse)) {
        for (const up of pathTo(warehouse.id, departments, links).reverse()) {
            counts.set(up.id, (counts.get(up.id) ?? 0) + 1);
            if (!up.isWarehouse) break; // the department it belongs to
        }
    }
    return counts;
}

/** Departments as a tree, those with nothing visible above them at the top. Warehouses come after departments, or not at all. */
export function buildTree(departments: Department[], links: DepartmentLink[], withWarehouses: boolean): DepartmentNode[] {
    const shown = departments
        .filter((d) => withWarehouses || !d.isWarehouse)
        .sort((a, b) => Number(a.isWarehouse) - Number(b.isWarehouse) || byName(a, b));
    const parentOf = new Map(shown.map((d) =>
        [d.id, pathTo(d.id, departments, links).filter((p) => withWarehouses || !p.isWarehouse).at(-1)?.id]));
    const counts = countWarehouses(departments, links);

    const build = (department: Department): DepartmentNode => ({
        department,
        children: shown.filter((d) => parentOf.get(d.id) === department.id).map(build),
        warehouses: department.isWarehouse ? 0 : counts.get(department.id) ?? 0,
    });
    return shown.filter((d) => !parentOf.get(d.id)).map(build);
}

/** Keeps what matches, and what it is in. */
export function filterTree(nodes: DepartmentNode[], matches: (d: Department) => boolean): DepartmentNode[] {
    return nodes.flatMap((node) => {
        const children = filterTree(node.children, matches);
        return matches(node.department) || children.length > 0 ? [{ ...node, children }] : [];
    });
}

export interface DepartmentRow {
    node: DepartmentNode;
    /** For each level above: does its line go on past this row. The last one is the row's own. */
    lines: boolean[];
}

export function toRows(nodes: DepartmentNode[], isClosed: (id: string) => boolean, above: boolean[] | null = null): DepartmentRow[] {
    return nodes.flatMap((node, i) => {
        const lines = above ? [...above, i < nodes.length - 1] : [];
        return [{ node, lines }, ...(isClosed(node.department.id) ? [] : toRows(node.children, isClosed, lines))];
    });
}
