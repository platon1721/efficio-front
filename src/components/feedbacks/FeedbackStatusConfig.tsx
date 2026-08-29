import { Sparkles, Clock, Eye, CheckCircle2 } from 'lucide-react';
import type { FeedbackStatus } from '../../types/api';

export interface StatusConfig {
    label: string;
    icon: typeof Sparkles;
    // Tailwind classes for the different surfaces.
    text: string;       // text color
    bg: string;         // soft background (status block)
    border: string;     // left accent bar / borders
    iconColor: string;  // icon tint
    ring: string;       // filter active ring
}

export const statusConfig: Record<FeedbackStatus, StatusConfig> = {
    New: {
        label: 'New',
        icon: Sparkles,
        text: 'text-blue-700',
        bg: 'bg-blue-50',
        border: 'border-blue-500',
        iconColor: 'text-blue-600',
        ring: 'ring-blue-500',
    },
    InProgress: {
        label: 'In progress',
        icon: Clock,
        text: 'text-amber-700',
        bg: 'bg-amber-50',
        border: 'border-amber-500',
        iconColor: 'text-amber-600',
        ring: 'ring-amber-500',
    },
    Reviewed: {
        label: 'Reviewed',
        icon: Eye,
        text: 'text-teal-700',
        bg: 'bg-teal-50',
        border: 'border-teal-500',
        iconColor: 'text-teal-600',
        ring: 'ring-teal-500',
    },
    Closed: {
        label: 'Closed',
        icon: CheckCircle2,
        text: 'text-green-700',
        bg: 'bg-green-50',
        border: 'border-green-500',
        iconColor: 'text-green-600',
        ring: 'ring-green-500',
    },
};