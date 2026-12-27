import { Lock } from 'lucide-react';
import { EmptyState } from './ui';

/** Shown instead of a page the user has no right to open. */
export function NoAccess() {
    return <EmptyState icon={Lock} text="You don't have access to this page." />;
}
