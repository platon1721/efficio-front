import { useEffect, useState, type ReactNode } from 'react';
import { Outlet, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Building2, LayoutDashboard, Boxes, Key, Landmark, MessageSquare, ListTodo, Menu, Warehouse, type LucideIcon } from 'lucide-react';
import { Logo } from '../components/brand/Logo';
import { toast } from 'sonner';
import { useAuth } from '../auth/AuthProvider';
import { NotificationBell } from "../components/notifications/NotificationBell.tsx";
import { ContextSelector } from '../components/context/ContextSelector';
import { useAccess } from '../access/AccessProvider';
import { Modules, hasModule } from '../access/modules';
import { managedCompanies } from '../access/companyAccess';
import { canAnywhere, openWarehouse, readProducts } from '../access/permissions';

export function AppLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    /** On a phone the menu is hidden until asked for, and goes away once something is chosen. */
    const [menuOpen, setMenuOpen] = useState(false);
    useEffect(() => setMenuOpen(false), [pathname]);
    const { context, activeTenant } = useAccess();
    const tenants = context?.tenants ?? [];
    // The menu follows the chosen company, or in "All contexts" all of them together.
    const uses = (code: string) => (activeTenant ? hasModule(activeTenant, code) : tenants.some((t) => hasModule(t, code)));

    // Unlike tasks, a warehouse is only for those with a right to one.
    const opensWarehouse = (activeTenant ? [activeTenant] : tenants)
        .some((t) => hasModule(t, Modules.warehouse) && [...openWarehouse, ...readProducts].some((key) => canAnywhere(t, key)));

    const managed = managedCompanies(tenants);

    const handleLogout = async () => {
        await logout();
        toast.success('Logged out');
        navigate('/login');
    };

    const initial = (user?.email ?? '?').charAt(0).toUpperCase();

    return (
        <div className="flex h-screen bg-gray-50">
            {/* Sidebar */}
            {menuOpen && <div aria-hidden className="fixed inset-0 z-40 bg-black/30 md:hidden" onClick={() => setMenuOpen(false)} />}
            <aside className={`${menuOpen ? 'flex' : 'hidden'} fixed inset-y-0 left-0 z-50 w-64 shrink-0 flex-col border-r border-gray-200/80 bg-white md:static md:z-auto md:flex`}>
                <div className="flex h-16 items-center px-5">
                    <Link to="/" aria-label="Efficio home"><Logo size="sm" /></Link>
                </div>

                <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
                    <NavItem to="/" icon={LayoutDashboard} end>Dashboard</NavItem>
                    {uses(Modules.tasks) && <NavItem to="/tasks" icon={ListTodo}>Tasks</NavItem>}
                    {uses(Modules.feedback) && <NavItem to="/feedbacks" icon={MessageSquare}>Feedbacks</NavItem>}
                    {opensWarehouse && <NavItem to="/warehouse" icon={Warehouse}>Warehouse</NavItem>}

                    {managed.length > 0 && (
                        <>
                            <NavHeading>Management</NavHeading>
                            <NavItem to="/tenants" icon={Building2}>{managed.length === 1 ? 'Company' : 'Companies'}</NavItem>
                        </>
                    )}

                    {/* Platform Admin section */}
                    {user?.isPlatformAdmin && (
                        <>
                            <NavHeading>Platform</NavHeading>
                            <NavItem to="/platform/tenants" icon={Landmark}>Tenants</NavItem>
                            <NavItem to="/modules" icon={Boxes}>Modules</NavItem>
                            <NavItem to="/permissions" icon={Key}>Permissions</NavItem>
                        </>
                    )}
                </nav>

                {/* User footer */}
                <div className="border-t border-gray-100 p-3">
                    <div className="flex items-center gap-3 rounded-xl px-2 py-2">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                            {initial}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-gray-900">{user?.email}</p>
                            {user?.isPlatformAdmin && (
                                <p className="text-xs font-medium text-brand-600">Platform Admin</p>
                            )}
                        </div>
                        <button
                            onClick={handleLogout}
                            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                            title="Log out"
                            aria-label="Log out"
                        >
                            <LogOut className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main content */}
            <main className="min-w-0 flex-1 overflow-auto">
                {/* Top bar */}
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200/80 bg-white/90 px-4 backdrop-blur md:px-6">
                    <button aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="-ml-1 mr-2 rounded-lg p-2 text-gray-500 hover:bg-gray-100 md:hidden">
                        <Menu className="h-5 w-5" />
                    </button>
                    <ContextSelector />
                    <div className="ml-auto"><NotificationBell /></div>
                </header>
                <div className="mx-auto max-w-[1400px] p-4 md:p-6 lg:p-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}

function NavItem({ to, icon: Icon, end, children }: { to: string; icon: LucideIcon; end?: boolean; children: ReactNode }) {
    return (
        <NavLink
            to={to}
            end={end}
            className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                        ? 'bg-brand-soft text-brand-700 ring-1 ring-brand-100'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
            }
        >
            {({ isActive }) => (
                <>
                    <Icon className={`h-[18px] w-[18px] ${isActive ? 'text-brand-600' : 'text-gray-400 group-hover:text-gray-600'}`} />
                    {children}
                </>
            )}
        </NavLink>
    );
}

function NavHeading({ children }: { children: ReactNode }) {
    return <p className="px-3 pb-1 pt-5 text-xs font-medium text-gray-400">{children}</p>;
}
