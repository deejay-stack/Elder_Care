import { useForm } from '@inertiajs/react';
import { Title, Field, Pagination } from '@/components/care/ui';
import { careTime } from '@/lib/care';
import type { Paginated } from '@/types/care';
type Item = {
    id: number;
    actor: string;
    action: string;
    subject_type: string;
    subject_id: number | null;
    metadata: Record<string, unknown> | null;
    created_at: string;
};
export default function Audit({
    logs,
    filterAction,
}: {
    logs: Paginated<Item>;
    filterAction: string;
}) {
    const form = useForm({ action: filterAction });
    return (
        <>
            <Title
                title="Activity logs"
                description="An accountable record of important changes and access to private records."
            />
            <form
                className="care-filters"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.get('/admin/audit');
                }}
            >
                <Field label="Filter action">
                    <input
                        value={form.data.action}
                        onChange={(e) => form.setData('action', e.target.value)}
                        placeholder="For example, request or credential"
                    />
                </Field>
                <div className="care-actions">
                    <button className="care-button">Filter activity</button>
                </div>
            </form>
            <div className="care-table-wrap">
                <table className="care-table">
                    <caption>Audit history</caption>
                    <thead>
                        <tr>
                            <th scope="col">Time</th>
                            <th scope="col">Actor</th>
                            <th scope="col">Action</th>
                            <th scope="col">Record</th>
                            <th scope="col">Details</th>
                        </tr>
                    </thead>
                    <tbody>
                        {logs.data.map((l) => (
                            <tr key={l.id}>
                                <td>{careTime(l.created_at)}</td>
                                <td>{l.actor}</td>
                                <td>{l.action}</td>
                                <td>
                                    {l.subject_type} #{l.subject_id ?? '—'}
                                </td>
                                <td
                                    style={{
                                        maxWidth: 300,
                                        overflowWrap: 'anywhere',
                                    }}
                                >
                                    {l.metadata
                                        ? JSON.stringify(l.metadata)
                                        : '—'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Pagination page={logs} />
        </>
    );
}
