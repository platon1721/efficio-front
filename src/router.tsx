import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PlatformRoute } from './components/PlatformRoute';
import { CompanyRoute } from './components/CompanyRoute';
import { DepartmentRoute } from './components/DepartmentRoute';
import { Permissions, openDepartment, openDepartmentMembers } from './access/permissions';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { TenantsPage } from './pages/tenants/TenantsPage';
import { TenantDetailPage } from './pages/tenants/TenantDetailPage.tsx';
import { DepartmentsPage } from './pages/departments/DepartmentsPage';
import { DepartmentDetailPage } from './pages/departments/DepartmentDetailPage';
import { ModulesPage } from './pages/security/ModulesPage';
import { PermissionsPage } from './pages/security/PermissionsPage';
import { DepartmentTypesPage } from './pages/departments/DepartmentTypesPage';
import { MembersPage } from './pages/members/MembersPage';
import { RolesPage } from './pages/security/RolesPage';
import { InvitationsPage } from './pages/invitations/InvitationsPage';
import { DepartmentMembersPage } from './pages/departments/DepartmentMembersPage';
import { FeedbackPage} from "./pages/feedback/FeedbackPage";
import { PlatformTenantsPage } from './pages/platform/PlatformTenantsPage';
import { PlatformTenantPage } from './pages/platform/PlatformTenantPage';
import { TasksPage } from './pages/tasks/TasksPage';
import { WarehouseLayout } from './pages/warehouse/WarehouseLayout';
import { WarehousePage } from './pages/warehouse/WarehousePage';
import { ProductsPage } from './pages/warehouse/ProductsPage';
import { ProductSetupPage } from './pages/warehouse/ProductSetupPage';
import { WarehouseDetailPage } from './pages/warehouse/WarehouseDetailPage';
import { InventoryPage } from './pages/warehouse/InventoryPage';
import { InventoriesPage } from './pages/warehouse/InventoriesPage';
import { SharedInventoryPage } from './pages/warehouse/SharedInventoryPage';

export const router = createBrowserRouter([
    // Public routes
    { path: '/login', element: <LoginPage /> },
    { path: '/register', element: <RegisterPage /> },

    // Protected routes
    {
        element: <ProtectedRoute />,
        children: [
            {
                element: <AppLayout />,
                children: [
                    { path: '/', element: <DashboardPage /> },
                    // Companies the user belongs to
                    { path: '/tenants', element: <TenantsPage /> },
                    // Company management: each page only for those with a right to it
                    { element: <CompanyRoute />, children: [{ path: '/tenants/:tenantId', element: <TenantDetailPage /> }] },
                    { element: <CompanyRoute area="departments" />, children: [{ path: '/tenants/:tenantId/departments', element: <DepartmentsPage /> }] },
                    { element: <CompanyRoute area="departmentTypes" />, children: [{ path: '/tenants/:tenantId/department-types', element: <DepartmentTypesPage /> }] },
                    { element: <CompanyRoute area="members" />, children: [{ path: '/tenants/:tenantId/members', element: <MembersPage /> }] },
                    {
                        element: <DepartmentRoute anyOf={openDepartment} />,
                        children: [{ path: '/tenants/:tenantId/departments/:departmentId', element: <DepartmentDetailPage /> }],
                    },
                    {
                        element: <DepartmentRoute anyOf={openDepartmentMembers} />,
                        children: [{ path: '/tenants/:tenantId/departments/:departmentId/members', element: <DepartmentMembersPage /> }],
                    },
                    {
                        element: <DepartmentRoute anyOf={[Permissions.roles.manage]} />,
                        children: [{ path: '/tenants/:tenantId/departments/:departmentId/roles', element: <RolesPage /> }],
                    },
                    // Platform admins only
                    {
                        element: <PlatformRoute />,
                        children: [
                            { path: '/platform/tenants', element: <PlatformTenantsPage /> },
                            { path: '/platform/tenants/:tenantId', element: <PlatformTenantPage /> },
                            { path: '/modules', element: <ModulesPage /> },
                            { path: '/permissions', element: <PermissionsPage /> },
                        ],
                    },
                    // Invitations
                    { path: '/invitations', element: <InvitationsPage /> },
                    // Feedbacks
                    { path: '/feedbacks', element: <FeedbackPage /> },
                    // Notifications link to /feedback?open=… — keep both paths working.
                    { path: '/feedback', element: <FeedbackPage /> },
                    // Tasks
                    { path: 'tasks', element: <TasksPage /> },
                    // Warehouse
                    {
                        path: '/warehouse',
                        element: <WarehouseLayout />,
                        children: [
                            { index: true, element: <WarehousePage /> },
                            { path: 'products', element: <ProductsPage key="products" kind="products" /> },
                            { path: 'recipes', element: <ProductsPage key="recipes" kind="recipes" /> },
                            { path: 'setup', element: <ProductSetupPage /> },
                            { path: 'inventories', element: <InventoriesPage /> },
                            { path: ':warehouseId', element: <WarehouseDetailPage /> },
                        ],
                    },
                    // Outside the warehouse pages: those asked to help may have no right to them.
                    { path: '/inventories/:tenantId/shared/:inventoryId', element: <SharedInventoryPage /> },
                    { path: '/inventories/:tenantId/:inventoryId', element: <InventoryPage /> },
                ],
            },
        ],
    },
]);