import type { MyTenant } from '../types/api';

/** Module codes the UI looks at. They mirror ModuleCodes.cs in the backend. */
export const Modules = {
    tasks: 'TASKS',
    feedback: 'FEEDBACK',
    warehouse: 'WAREHOUSE',
} as const;

const moduleNames: Record<string, string> = {
    [Modules.tasks]: 'Tasks',
    [Modules.feedback]: 'Feedback',
    [Modules.warehouse]: 'Warehouse',
};

/** Names of a company's modules; the always-on General isn't worth naming. */
export const namesOfModules = (codes: string[]) =>
    codes.filter((c) => c !== 'GENERAL').map((c) => moduleNames[c] ?? c).sort();

export const hasModule = (tenant: MyTenant | null | undefined, code: string) =>
    tenant?.modules.includes(code) ?? false;
