import { Title, Pagination, Empty } from '@/components/care/ui';
import { careTime } from '@/lib/care';
import type { Paginated } from '@/types/care';
type Item = {
    id: number;
    service_request_id: number;
    messages_count: number;
    participants_count: number;
    updated_at: string;
};
export default function Communications({
    conversations,
}: {
    conversations: Paginated<Item>;
}) {
    return (
        <>
            <Title
                title="Communications oversight"
                description="Operational conversation metadata for authorized administration."
            />
            <p className="care-note">
                This view contains conversation identifiers, participant counts
                and message counts. Private message bodies are accessible only
                to conversation participants.
            </p>
            {conversations.data.length ? (
                <div className="care-table-wrap">
                    <table className="care-table">
                        <caption>Conversation metadata</caption>
                        <thead>
                            <tr>
                                <th scope="col">Conversation</th>
                                <th scope="col">Request</th>
                                <th scope="col">Participants</th>
                                <th scope="col">Messages</th>
                                <th scope="col">Latest activity</th>
                            </tr>
                        </thead>
                        <tbody>
                            {conversations.data.map((c) => (
                                <tr key={c.id}>
                                    <td>#{c.id}</td>
                                    <td>#{c.service_request_id}</td>
                                    <td>{c.participants_count}</td>
                                    <td>{c.messages_count}</td>
                                    <td>{careTime(c.updated_at)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <Empty
                    title="No conversation metadata yet."
                    description="A service request creates a private participant conversation."
                />
            )}
            <Pagination page={conversations} />
        </>
    );
}
