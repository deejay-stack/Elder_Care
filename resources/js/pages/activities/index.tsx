import { Link } from '@inertiajs/react';
import { Title, Empty, Pagination, Badge } from '@/components/care/ui';
import { careTime } from '@/lib/care';
import type { Appointment, Paginated } from '@/types/care';
type Item = Appointment & {
    tasks_count: number;
    completed_tasks_count: number;
    activities_count: number;
};
export default function Activities({
    appointments,
}: {
    appointments: Paginated<Item>;
}) {
    return (
        <>
            <Title
                title="Care activities"
                description="Follow agreed care tasks and factual updates for authorized appointments."
            />
            {appointments.data.length ? (
                <div className="care-record-list">
                    {appointments.data.map((a) => (
                        <article className="care-card" key={a.appointment_id}>
                            <span className="care-eyebrow">
                                {careTime(a.starts_at)}
                            </span>
                            <h2>
                                <Link
                                    href={`/appointments/${a.appointment_id}`}
                                >
                                    {a.elderly_name} · {a.service}
                                </Link>
                            </h2>
                            <Badge status={a.appointment_status} />
                            <p>
                                {a.completed_tasks_count} of {a.tasks_count}{' '}
                                tasks completed · {a.activities_count} factual
                                updates
                            </p>
                            <div className="care-actions">
                                <Link
                                    href={`/appointments/${a.appointment_id}`}
                                >
                                    Review tasks and activity history →
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <Empty
                    title="Care updates will appear here."
                    description="Once an appointment is confirmed, authorized participants can review its care tasks and recorded activities."
                />
            )}
            <Pagination page={appointments} />
        </>
    );
}
