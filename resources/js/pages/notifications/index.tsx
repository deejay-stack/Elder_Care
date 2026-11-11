import { Link, router } from '@inertiajs/react';
import { Title, Empty, Pagination, Badge } from '@/components/care/ui';
import { careTime } from '@/lib/care';
import type { Paginated } from '@/types/care';
type Notice = {
    id: string;
    data: { title: string; url: string };
    read_at: string | null;
    created_at: string;
};
export default function Notifications({
    notifications,
}: {
    notifications: Paginated<Notice>;
}) {
    return (
        <>
            <Title
                title="Notifications"
                description="Important care and account updates, saved in one place."
                action={
                    <button
                        className="care-button secondary"
                        onClick={() =>
                            router.post(
                                '/notifications/read',
                                {},
                                { preserveScroll: true },
                            )
                        }
                    >
                        Mark all as read
                    </button>
                }
            />
            {notifications.data.length ? (
                <div className="care-record-list">
                    {notifications.data.map((n) => (
                        <article key={n.id} className="care-card care-booking">
                            <div>
                                <span className="care-eyebrow">
                                    {careTime(n.created_at)}
                                </span>
                                <h2>
                                    <Link href={n.data.url}>
                                        {n.data.title}
                                    </Link>
                                </h2>
                                <Badge status={n.read_at ? 'read' : 'unread'} />
                            </div>
                            <button
                                className="care-button secondary"
                                onClick={() =>
                                    router.post(
                                        `/notifications/${n.id}/read`,
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                Mark {n.read_at ? 'unread' : 'read'}
                            </button>
                        </article>
                    ))}
                </div>
            ) : (
                <Empty
                    title="You’re all caught up."
                    description="Notifications about requests, schedules, care activities and account reviews will be saved here."
                />
            )}
            <Pagination page={notifications} />
        </>
    );
}
