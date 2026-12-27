import type { CompanyAccess, MyTenant } from '../types/api';

/** True if there is anything to open under Company. */
export const opensCompany = (access: CompanyAccess | undefined) =>
    !!access && (access.departments || access.members || access.departmentTypes);

/** The companies the user has something to manage in. */
export const managedCompanies = (tenants: MyTenant[] | undefined) => (tenants ?? []).filter((t) => opensCompany(t.access));
