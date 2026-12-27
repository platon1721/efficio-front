import { Building2, Tag, ListChecks, BadgeCheck } from 'lucide-react';
import type { Feedback } from '../../types/api';
import { ListCard, AsidePerson, Avatar, Chip } from '../ui';
import { statusConfig } from './FeedbackStatusConfig';

/** A feedback in the list: the shared ListCard with departments and tags as chips, author on the right. */
export function FeedbackCard({ feedback, timeAgo, onOpen }: {
    feedback: Feedback;
    timeAgo: (iso: string) => string;
    onOpen: () => void;
}) {
    const author = feedback.authorName ?? 'Unknown';
    return (
        <ListCard
            status={statusConfig[feedback.status]}
            title={feedback.title}
            subtitle={feedback.body}
            onOpen={onOpen}
            meta={
                <>
                    {feedback.response && <Chip icon={BadgeCheck} tone="violet">Responded</Chip>}
                    {feedback.linkedTaskStatus && (
                        <Chip icon={ListChecks} tone="emerald" title={feedback.linkedTaskTitle}>
                            Task {feedback.linkedTaskStatus === 'Completed' ? 'done' : feedback.linkedTaskStatus === 'Cancelled' ? 'cancelled' : feedback.linkedTaskStatus === 'Draft' ? 'being prepared' : 'in progress'}
                        </Chip>
                    )}
                    {feedback.departments.map((d) => <Chip key={d.departmentId} icon={Building2} tone="blue">{d.name}</Chip>)}
                    {feedback.tags.map((t) => <Chip key={t} icon={Tag}>{t}</Chip>)}
                </>
            }
            aside={<AsidePerson name={author} avatar={<Avatar person={{ id: author, name: author }} size="md" />} when={timeAgo(feedback.createdAt)} />}
        />
    );
}
