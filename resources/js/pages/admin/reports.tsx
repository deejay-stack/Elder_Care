import { SubmitButton } from '@/components/care/submit-button';
import { useForm } from '@inertiajs/react';
import {
    Title,
    Field,
    Errors,
    Pagination,
    Badge,
    StatCards,
} from '@/components/care/ui';
import { careTime, statusText } from '@/lib/care';
import type { Paginated } from '@/types/care';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
type Row = {
    id: number;
    caregiver: string;
    service: string;
    starts_at: string;
    status: string;
    activities_count: number;
};
export default function Reports({
    filters,
    summary,
    records,
}: {
    filters: { from: string; to: string; status: string };
    summary: { status: string; total: number }[];
    records: Paginated<Row>;
}) {
    const form = useForm(filters);
    const query = new URLSearchParams({ ...filters, export: 'csv' }).toString();
    const max = Math.max(1, ...summary.map((s) => Number(s.total)));
    return (
        <>
            <Title
                title="Administrative reports"
                description="Appointment and activity summaries from actual platform records. Dates refer to the scheduled start in Philippine time."
                action={
                    <div className="care-actions" style={{ marginTop: 0 }}>
                        <a
                            className="care-button secondary"
                            href={`/admin/reports?${query}`}
                        >
                            Export CSV
                        </a>
                        <button
                            className="care-button secondary"
                            onClick={() => window.print()}
                        >
                            Print current report page
                        </button>
                    </div>
                }
            />
            <form
                className="care-card care-filters"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.get('/admin/reports');
                }}
            >
                <Errors errors={form.errors} />
                <Field label="From date">
                    <input
                        type="date"
                        required
                        value={form.data.from}
                        onChange={(e) => form.setData('from', e.target.value)}
                    />
                </Field>
                <Field label="Through date">
                    <input
                        type="date"
                        required
                        value={form.data.to}
                        onChange={(e) => form.setData('to', e.target.value)}
                    />
                </Field>
                <Field label="Appointment status">
                    <select
                        value={form.data.status}
                        onChange={(e) => form.setData('status', e.target.value)}
                    >
                        <option value="">All statuses</option>
                        {[
                            'scheduled',
                            'in_progress',
                            'completed',
                            'cancelled',
                        ].map((s) => (
                            <option key={s} value={s}>
                                {statusText(s)}
                            </option>
                        ))}
                    </select>
                </Field>
                <div className="care-actions">
                    <SubmitButton
                        processing={form.processing}
                        className="care-button"
                        disabled={form.processing}
                    >
                        Apply report filters
                    </SubmitButton>
                </div>
            </form>
            <StatCards
                items={summary.map((s) => ({
                    label: statusText(s.status),
                    value: Number(s.total),
                }))}
            />
            <div className="care-card" style={{ marginBottom: 25 }}>
                <h2>Appointments by status</h2>
                <TooltipProvider delayDuration={200}>
                    <div className="care-bars">
                        {summary.map((s) => (
                            <div key={s.status}>
                                <span>{statusText(s.status)}</span>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div
                                            className="care-bar-track"
                                            role="img"
                                            tabIndex={0}
                                            aria-label={`${statusText(s.status)}: ${s.total} appointments`}
                                        >
                                            <div
                                                className="care-bar-fill"
                                                style={{
                                                    width: `${(Number(s.total) / max) * 100}%`,
                                                }}
                                            />
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        {statusText(s.status)}: {s.total}{' '}
                                        appointments in the selected date range
                                    </TooltipContent>
                                </Tooltip>
                                <strong>{s.total}</strong>
                            </div>
                        ))}
                        {!summary.length && (
                            <p>No appointments match this date range.</p>
                        )}
                    </div>
                </TooltipProvider>
            </div>
            <div className="care-table-wrap">
                <table className="care-table">
                    <caption>Filtered appointment records</caption>
                    <thead>
                        <tr>
                            <th scope="col">ID</th>
                            <th scope="col">Scheduled start</th>
                            <th scope="col">Caregiver</th>
                            <th scope="col">Assistance</th>
                            <th scope="col">Status</th>
                            <th scope="col">Care updates</th>
                        </tr>
                    </thead>
                    <tbody>
                        {records.data.map((r) => (
                            <tr key={r.id}>
                                <td>#{r.id}</td>
                                <td>{careTime(r.starts_at)}</td>
                                <td>{r.caregiver}</td>
                                <td>{r.service}</td>
                                <td>
                                    <Badge status={r.status} />
                                </td>
                                <td>{r.activities_count}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Pagination page={records} />
        </>
    );
}
