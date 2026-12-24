import { useId } from 'react';

const TOP = 'M0 109C-2 45 40 0 100 0H187a21 21 0 0 1 0 42H112C60 42 18 64 0 109Z';
const C = 'M180 100H72.5A72.5 72.5 0 0 0 72.5 245H186a21.5 21.5 0 0 0 0-43H75A23.5 23.5 0 0 1 75 155H180a27.5 27.5 0 0 0 0-55Z';

/** The Efficio "E": a sweeping top stroke over an open C, blue → violet. */
export function LogoMark({ className = 'h-8 w-auto', mono }: { className?: string; mono?: boolean }) {
    const id = useId().replace(/:/g, '');
    const fill = mono ? 'currentColor' : `url(#${id}g)`;
    return (
        <svg viewBox="0 0 208 245" className={className} aria-hidden="true">
            {!mono && (
                <defs>
                    <linearGradient id={`${id}g`} x1="10" y1="0" x2="160" y2="245" gradientUnits="userSpaceOnUse">
                        <stop offset="0" stopColor="#2F7BFF" />
                        <stop offset="0.5" stopColor="#6366F1" />
                        <stop offset="1" stopColor="#8B5CF6" />
                    </linearGradient>
                    <radialGradient id={`${id}s`} cx="58" cy="205" r="62" gradientUnits="userSpaceOnUse">
                        <stop offset="0" stopColor="#3B1FA8" stopOpacity="0.32" />
                        <stop offset="1" stopColor="#3B1FA8" stopOpacity="0" />
                    </radialGradient>
                    <clipPath id={`${id}c`}><path d={C} /></clipPath>
                </defs>
            )}
            <path d={TOP} fill={fill} />
            <path d={C} fill={fill} />
            {!mono && <rect x="0" y="100" width="140" height="145" fill={`url(#${id}s)`} clipPath={`url(#${id}c)`} />}
        </svg>
    );
}

/** Mark height in px; the wordmark and tagline scale from it. */
const sizes = { sm: 30, md: 48, lg: 88 } as const;

/** Mark + wordmark, optionally with the tagline under the word. */
export function Logo({ size = 'sm', tagline, inverted }: { size?: keyof typeof sizes; tagline?: boolean; inverted?: boolean }) {
    const word = inverted ? 'text-white' : 'text-gray-900';
    return (
        <span className={`inline-flex ${tagline ? 'items-start gap-[0.33em]' : 'items-center gap-[0.3em]'}`} style={{ fontSize: sizes[size] }}>
            <LogoMark className="block h-[1em] w-auto shrink-0" />
            <span className={`flex flex-col ${tagline ? 'pt-[0.07em]' : ''}`}>
                <span className={`${tagline ? 'text-[0.87em]' : 'text-[0.8em]'} font-[650] leading-none tracking-[-0.01em] ${word}`}>Efficio</span>
                {tagline && (
                    <span className={`mt-[0.42em] whitespace-nowrap text-[0.138em] font-medium leading-none tracking-[0.12em] ${inverted ? 'text-gray-300' : 'text-[#64709A]'}`}>
                        WORK. TOGETHER. EFFICIENTLY.
                    </span>
                )}
            </span>
        </span>
    );
}
