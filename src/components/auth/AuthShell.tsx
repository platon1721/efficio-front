import { useState, type ComponentProps, type ReactNode } from 'react';
import { Eye, EyeOff, type LucideIcon } from 'lucide-react';
import { Logo } from '../brand/Logo';

/** Sign-in / sign-up frame: soft brand waves, the full logo and a centred card. */
export function AuthShell({ title, subtitle, children, footer }: {
    title: string;
    subtitle: string;
    children: ReactNode;
    footer: ReactNode;
}) {
    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gray-50 px-4 py-10">
            <Waves />
            <div className="relative w-full max-w-md">
                <div className="mb-10 flex justify-center">
                    <Logo size="lg" tagline />
                </div>
                <div className="rounded-3xl border border-white/70 bg-white/85 p-8 shadow-[0_20px_60px_-20px_rgba(79,70,229,0.25)] backdrop-blur-sm sm:p-10">
                    <div className="mb-6 text-center">
                        <h1 className="text-3xl font-bold tracking-tight text-gray-900">{title}</h1>
                        <p className="mt-1.5 text-gray-500">{subtitle}</p>
                    </div>
                    {children}
                    <div className="mt-6 flex items-center gap-3 text-sm text-gray-500">
                        <span className="h-px flex-1 bg-gray-200" />
                        <span>{footer}</span>
                        <span className="h-px flex-1 bg-gray-200" />
                    </div>
                </div>
            </div>
        </div>
    );
}

function Waves() {
    return (
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
            <defs>
                <linearGradient id="authWaveA" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#c4b5fd" stopOpacity="0.7" />
                    <stop offset="1" stopColor="#93c5fd" stopOpacity="0.35" />
                </linearGradient>
                <linearGradient id="authWaveB" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#bfdbfe" stopOpacity="0.4" />
                    <stop offset="1" stopColor="#a78bfa" stopOpacity="0.75" />
                </linearGradient>
            </defs>
            <path d="M0 0h430C330 90 250 170 120 220 70 240 30 250 0 255Z" fill="url(#authWaveA)" />
            <path d="M0 0h300C220 120 120 170 0 190Z" fill="#a5b4fc" fillOpacity="0.25" />
            <path d="M1440 900H1050c120-60 200-150 290-200 40-22 70-34 100-40Z" fill="url(#authWaveB)" />
            <path d="M1440 900h-260c90-40 170-110 260-140Z" fill="#818cf8" fillOpacity="0.25" />
        </svg>
    );
}

const inputBase =
    'block w-full rounded-xl border border-gray-300 bg-white py-3 pl-11 pr-4 text-[15px] text-gray-900 placeholder:text-gray-400 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100';

/** Label, leading icon and error under one input. */
export function AuthField({ id, label, icon: Icon, error, trailing, ...input }: ComponentProps<'input'> & {
    id: string;
    label: string;
    icon: LucideIcon;
    error?: string;
    trailing?: ReactNode;
}) {
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-gray-900">{label}</label>
            <div className="relative">
                <Icon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input id={id} className={`${inputBase} ${trailing ? 'pr-12' : ''} ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : ''}`} {...input} />
                {trailing && <span className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</span>}
            </div>
            {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
        </div>
    );
}

/** A password field with a show/hide toggle. */
export function PasswordField(props: Omit<ComponentProps<typeof AuthField>, 'type' | 'trailing'>) {
    const [shown, setShown] = useState(false);
    return (
        <AuthField
            {...props}
            type={shown ? 'text' : 'password'}
            trailing={
                <button type="button" onClick={() => setShown((s) => !s)} aria-label={shown ? 'Hide password' : 'Show password'}
                    className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
                    {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
            }
        />
    );
}

/** The full-width gradient submit button. */
export function AuthSubmit({ busy, children }: { busy: boolean; children: ReactNode }) {
    return (
        <button type="submit" disabled={busy}
            className="w-full rounded-xl bg-brand-gradient px-4 py-3.5 text-base font-semibold text-white shadow-[0_8px_20px_-8px_rgba(79,70,229,0.6)] transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 disabled:opacity-60">
            {children}
        </button>
    );
}
