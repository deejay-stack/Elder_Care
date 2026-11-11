import { Link } from '@inertiajs/react';
import { Title, BookingList, Pagination, Empty } from '@/components/care/ui';
import type { Booking, Paginated } from '@/types/care';
import { statusText } from '@/lib/care';
export default function Requests({
    requests,
    filterStatus,
}: {
    requests: Paginated<Booking>;
    filterStatus: string | null;
}) {
    return (
        <>
            <Title
                title="Service requests"
                description="Follow each request from its first conversation through agreed care."
            />
            <nav
                className="care-actions"
                aria-label="Filter request status"
                style={{ marginBottom: 25 }}
            >
                {[
                    '',
                    'pending',
                    'scheduled',
                    'in_progress',
                    'completed',
                    'cancelled',
                    'declined',
                    'reschedule_requested',
                ].map((s) => (
                    <Link
                        className={`care-button ${s === (filterStatus ?? '') ? '' : 'secondary'}`}
                        key={s}
                        href={s ? `/requests?status=${s}` : '/requests'}
                    >
                        {s ? statusText(s) : 'All requests'}
                    </Link>
                ))}
            </nav>
            {requests.data.length ? (
                <BookingList bookings={requests.data} />
            ) : (
                <Empty
                    title="No requests in this view."
                    description="New care requests and their recorded status will appear here."
                />
            )}
            <Pagination page={requests} />
        </>
    );
}
