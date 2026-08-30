import { Sparkles, Clock, Eye, CheckCircle2 } from 'lucide-react';
import type { FeedbackStatus } from '../../types/api';

export interface StatusConfig {
    label: string;
    icon: typeof Sparkles;
    text: string;
    bg: string;
    border: string;       // strong border / accent bar (border-*-500)
    borderSoft: string;   // soft border for pills (border-*-200)
    iconColor: string;
    ring: string;
}

// Colour logic: New (blue, start) → Reviewed (violet, someone engaged) →
// Closed (green, done). In progress (amber) sits off to the side. Violet keeps
// Reviewed clearly distinct from both blue and green.
export const statusConfig: Record<FeedbackStatus, StatusConfig> = {
    New: {
        label: 'New',
        icon: Sparkles,
        text: 'text-blue-700',
        bg: 'bg-blue-50',
        border: 'border-blue-500',
        borderSoft: 'border-blue-200',
        iconColor: 'text-blue-600',
        ring: 'ring-blue-500',
    },
    InProgress: {
        label: 'In progress',
        icon: Clock,
        text: 'text-amber-700',
        bg: 'bg-amber-50',
        border: 'border-amber-500',
        borderSoft: 'border-amber-200',
        iconColor: 'text-amber-600',
        ring: 'ring-amber-500',
    },
    Reviewed: {
        label: 'Reviewed',
        icon: Eye,
        text: 'text-violet-700',
        bg: 'bg-violet-50',
        border: 'border-violet-500',
        borderSoft: 'border-violet-200',
        iconColor: 'text-violet-600',
        ring: 'ring-violet-500',
    },
    Closed: {
        label: 'Closed',
        icon: CheckCircle2,
        text: 'text-green-700',
        bg: 'bg-green-50',
        border: 'border-green-500',
        borderSoft: 'border-green-200',
        iconColor: 'text-green-600',
        ring: 'ring-green-500',
    },
};