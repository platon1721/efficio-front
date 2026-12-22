import type { LucideIcon } from 'lucide-react';

/**
 * How a status looks everywhere it appears: list cards, badges, side panels.
 * Each module keeps its own status map, but every entry has this shape.
 */
export interface StatusStyle {
    label: string;
    icon: LucideIcon;
    text: string;        // text-*-700
    bg: string;          // bg-*-50
    borderSoft: string;  // border-*-200
    iconColor: string;   // text-*-600
}
