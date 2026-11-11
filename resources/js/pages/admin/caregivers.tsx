import { Link } from '@inertiajs/react';
import { Title, Badge, Pagination, Empty } from '@/components/care/ui';
import type { Paginated } from '@/types/care';
type Item = {
    id: number;
    name: string;
    area: string | null;
    status: string;
    is_demo: boolean;
};
export default function Caregivers({
    caregivers,
    filterStatus,
}: {
    caregivers: Paginated<Item>;
    filterStatus: string | null;
}) {
    return (
        <>
            <Title
                title="Caregiver management"
                description="Review applications, professional records and verification history."
            />
            <nav
                className="care-actions"
                aria-label="Application status"
                style={{ marginBottom: 25 }}
            >
                {['', 'pending', 'approved', 'rejected', 'suspended'].map(
                    (s) => (
                        <Link
                            className={`care-button ${s === (filterStatus ?? '') ? '' : 'secondary'}`}
                            href={
                                s
                                    ? `/admin/caregivers?status=${s}`
                                    : '/admin/caregivers'
                            }
                            key={s}
                        >
                            {s || 'All applications'}
                        </Link>
                    ),
                )}
            </nav>
            {caregivers.data.length ? (
                <div className="care-table-wrap">
                    <table className="care-table">
                        <caption>Caregiver professional records</caption>
                        <thead>
                            <tr>
                                <th scope="col">Caregiver</th>
                                <th scope="col">Service area</th>
                                <th scope="col">Review status</th>
                                <th scope="col">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {caregivers.data.map((c) => (
                                <tr key={c.id}>
                                    <td>
                                        {c.name}
                                        {c.is_demo && (
                                            <small> · Fictional sample</small>
                                        )}
                                    </td>
                                    <td>{c.area || 'Not yet supplied'}</td>
                                    <td>
                                        <Badge status={c.status} />
                                    </td>
                                    <td>
                                        <Link
                                            href={`/admin/caregivers/${c.id}`}
                                        >
                                            Review application
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <Empty
                    title="No applications in this view."
                    description="Caregiver applications will appear here after registration."
                />
            )}
            <Pagination page={caregivers} />
        </>
    );
}
