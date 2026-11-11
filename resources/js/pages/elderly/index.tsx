import { Link } from '@inertiajs/react';
import { Title, Empty, Pagination, Badge } from '@/components/care/ui';
import type { Paginated } from '@/types/care';
export default function ElderlyIndex({
    profiles,
    canCreate,
}: {
    profiles: Paginated<{
        id: number;
        full_name: string;
        date_of_birth: string;
        archived: boolean;
    }>;
    canCreate: boolean;
}) {
    return (
        <>
            <Title
                title="Elderly profiles"
                description="Private information for the people you are authorized to support."
                action={
                    canCreate && (
                        <Link className="care-button" href="/elderly/create">
                            Add elderly profile +
                        </Link>
                    )
                }
            />
            {profiles.data.length ? (
                <div className="care-grid">
                    {profiles.data.map((p) => (
                        <article key={p.id} className="care-card">
                            <h2>
                                <Link href={`/elderly/${p.id}`}>
                                    {p.full_name}
                                </Link>
                            </h2>
                            <p>Born {p.date_of_birth}</p>
                            {p.archived && <Badge status="archived" />}
                            <div className="care-actions">
                                <Link href={`/elderly/${p.id}`}>
                                    View private profile →
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <Empty
                    title="Care starts with knowing someone."
                    description="Authorized elderly profiles will appear here. Families can add the information needed to arrange nonmedical support."
                    href={canCreate ? '/elderly/create' : undefined}
                    action="Add an elderly profile"
                />
            )}
            <Pagination page={profiles} />
        </>
    );
}
