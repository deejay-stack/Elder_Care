import { Link } from '@inertiajs/react';
import { Title, Empty, Pagination, Badge } from '@/components/care/ui';
import type { Paginated } from '@/types/care';
type Conversation = {
    id: number;
    service: string;
    participants: string[];
    unread_count: number;
};
export default function Inbox({
    conversations,
}: {
    conversations: Paginated<Conversation>;
}) {
    return (
        <>
            <Title
                title="Messages"
                description="Private conversations with the people involved in your care requests."
            />
            <p className="care-note">
                For care coordination. Contact appropriate emergency services
                directly for urgent concerns.
            </p>
            {conversations.data.length ? (
                <div className="care-record-list">
                    {conversations.data.map((c) => (
                        <article className="care-card care-booking" key={c.id}>
                            <div>
                                <h2>
                                    <Link href={`/messages/${c.id}`}>
                                        {c.service}
                                    </Link>
                                </h2>
                                <p>{c.participants.join(' · ')}</p>
                            </div>
                            {c.unread_count > 0 && (
                                <Badge status={`${c.unread_count} unread`} />
                            )}
                        </article>
                    ))}
                </div>
            ) : (
                <Empty
                    title="A conversation starts with a care request."
                    description="Submitting a request creates a private conversation with the selected caregiver."
                />
            )}
            <Pagination page={conversations} />
        </>
    );
}
