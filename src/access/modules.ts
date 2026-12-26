import type { MyTenant } from '../types/api';

/** Module codes the UI looks at. They mirror ModuleCodes.cs in the backend. */
export const Modules = {
    tasks: 'TASKS',
    feedback: 'FEEDBACK',
} as const;

export const hasModule = (tenant: MyTenant | null | undefined, code: string) =>
    tenant?.modules.includes(code) ?? false;
