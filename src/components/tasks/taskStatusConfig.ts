import { CalendarClock, PlayCircle, Eye, RotateCcw, CheckCircle2, XCircle, PencilLine } from 'lucide-react';
import type { TaskDisplayStatus, TaskPriority } from '../../types/api';

export interface StatusConfig {
    label: string;
    icon: typeof PlayCircle;
    text: string;
    bg: string;
    border: string;
    borderSoft: string;
    iconColor: string;
}

// Scheduled (slate, waiting for its start) → Active (blue) → In review (violet)
// → Completed (green). Sent back (rose) asks for attention; Cancelled is grey.
export const taskStatusConfig: Record<TaskDisplayStatus, StatusConfig> = {
    Scheduled: {
        label: 'Scheduled', icon: CalendarClock,
        text: 'text-slate-700', bg: 'bg-slate-50', border: 'border-slate-400',
        borderSoft: 'border-slate-200', iconColor: 'text-slate-500',
    },
    Active: {
        label: 'Active', icon: PlayCircle,
        text: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-500',
        borderSoft: 'border-blue-200', iconColor: 'text-blue-600',
    },
    WaitingForReview: {
        label: 'In review', icon: Eye,
        text: 'text-violet-700', bg: 'bg-violet-50', border: 'border-violet-500',
        borderSoft: 'border-violet-200', iconColor: 'text-violet-600',
    },
    Rejected: {
        label: 'Sent back', icon: RotateCcw,
        text: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-500',
        borderSoft: 'border-rose-200', iconColor: 'text-rose-600',
    },
    Completed: {
        label: 'Completed', icon: CheckCircle2,
        text: 'text-green-700', bg: 'bg-green-50', border: 'border-green-500',
        borderSoft: 'border-green-200', iconColor: 'text-green-600',
    },
    Cancelled: {
        label: 'Cancelled', icon: XCircle,
        text: 'text-gray-500', bg: 'bg-gray-100', border: 'border-gray-400',
        borderSoft: 'border-gray-200', iconColor: 'text-gray-400',
    },
    // Not published yet: only its creator sees it.
    Draft: {
        label: 'Draft', icon: PencilLine,
        text: 'text-stone-600', bg: 'bg-stone-50', border: 'border-stone-400',
        borderSoft: 'border-dashed border-stone-300', iconColor: 'text-stone-500',
    },
};

export interface PriorityConfig {
    label: string;
    text: string;
    bg: string;
    dot: string;
}

export const priorityConfig: Record<TaskPriority, PriorityConfig> = {
    High: { label: 'High', text: 'text-red-700', bg: 'bg-red-50', dot: 'bg-red-500' },
    Medium: { label: 'Medium', text: 'text-amber-700', bg: 'bg-amber-50', dot: 'bg-amber-500' },
    Low: { label: 'Low', text: 'text-gray-600', bg: 'bg-gray-100', dot: 'bg-gray-400' },
};
