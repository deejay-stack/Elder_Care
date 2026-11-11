import { SubmitButton } from '@/components/care/submit-button';
import { Link, useForm } from '@inertiajs/react';
import { Title, Badge, Field, Errors, Pagination } from '@/components/care/ui';
import { careTime } from '@/lib/care';
import type { Appointment, Elderly, Paginated } from '@/types/care';
type Task = { id: number; title: string; status: string };
type Activity = {
    id: number;
    note: string;
    task_status: string | null;
    recorded_at: string;
    author: string;
};
export default function AppointmentShow({
    appointment: a,
    elderly,
    tasks,
    activities,
}: {
    appointment: Appointment;
    elderly: Elderly | null;
    tasks: Task[];
    activities: Paginated<Activity>;
}) {
    const form = useForm({
        note: '',
        care_task_id: '',
        task_status: 'completed',
    });
    const task = useForm({ title: '' });
    return (
        <>
            <Title
                title={`${a.service} · appointment #${a.appointment_id}`}
                description={`${careTime(a.starts_at)} until ${careTime(a.ends_at)}`}
                action={
                    <Link
                        className="care-button secondary"
                        href={`/requests/${a.id}`}
                    >
                        Manage request
                    </Link>
                }
            />
            <Badge status={a.appointment_status} />
            <div className="care-details" style={{ marginTop: 24 }}>
                <div>
                    <article className="care-card">
                        <h2>Care tasks</h2>
                        {tasks.map((t) => (
                            <div className="care-activity care-row" key={t.id}>
                                <span style={{ flex: 1 }}>{t.title}</span>
                                <Badge status={t.status} />
                            </div>
                        ))}
                        {a.can_record && (
                            <form
                                className="care-form"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    task.post(
                                        `/appointments/${a.appointment_id}/tasks`,
                                        {
                                            preserveScroll: true,
                                            onSuccess: () => task.reset(),
                                        },
                                    );
                                }}
                            >
                                <Errors errors={task.errors} />
                                <Field label="Add an agreed care task">
                                    <input
                                        required
                                        value={task.data.title}
                                        onChange={(e) =>
                                            task.setData(
                                                'title',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <SubmitButton
                                    processing={task.processing}
                                    className="care-button secondary"
                                    disabled={task.processing}
                                >
                                    Add task
                                </SubmitButton>
                            </form>
                        )}
                    </article>
                    {a.can_record && (
                        <form
                            className="care-card care-form"
                            style={{ marginTop: 24 }}
                            onSubmit={(e) => {
                                e.preventDefault();
                                form.post(
                                    `/appointments/${a.appointment_id}/activities`,
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => form.reset('note'),
                                    },
                                );
                            }}
                        >
                            <h2>Record a factual care activity</h2>
                            <Errors errors={form.errors} />
                            <Field
                                label="Related task (optional)"
                                error={form.errors.care_task_id}
                            >
                                <select
                                    value={form.data.care_task_id}
                                    onChange={(e) =>
                                        form.setData(
                                            'care_task_id',
                                            e.target.value,
                                        )
                                    }
                                >
                                    <option value="">
                                        General care update
                                    </option>
                                    {tasks.map((t) => (
                                        <option value={t.id} key={t.id}>
                                            {t.title}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            {form.data.care_task_id && (
                                <Field
                                    label="Task status"
                                    error={form.errors.task_status}
                                >
                                    <select
                                        value={form.data.task_status}
                                        onChange={(e) =>
                                            form.setData(
                                                'task_status',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="in_progress">
                                            In progress
                                        </option>
                                        <option value="completed">
                                            Completed
                                        </option>
                                    </select>
                                </Field>
                            )}
                            <Field
                                label="Factual activity note"
                                error={form.errors.note}
                            >
                                <textarea
                                    required
                                    minLength={3}
                                    maxLength={2000}
                                    value={form.data.note}
                                    onChange={(e) =>
                                        form.setData('note', e.target.value)
                                    }
                                    placeholder="Record what was done or observed. Do not prescribe or alter professional instructions."
                                />
                            </Field>
                            <SubmitButton
                                processing={form.processing}
                                className="care-button"
                                disabled={form.processing}
                            >
                                {form.processing
                                    ? 'Saving…'
                                    : 'Save care activity'}
                            </SubmitButton>
                        </form>
                    )}
                    <article className="care-card" style={{ marginTop: 24 }}>
                        <h2>Activity history</h2>
                        {activities.data.length ? (
                            activities.data.map((activity) => (
                                <div
                                    className="care-activity"
                                    key={activity.id}
                                >
                                    <small>
                                        {careTime(activity.recorded_at)} ·{' '}
                                        {activity.author}
                                    </small>
                                    <p>{activity.note}</p>
                                    {activity.task_status && (
                                        <Badge status={activity.task_status} />
                                    )}
                                </div>
                            ))
                        ) : (
                            <p>No care activities have been recorded yet.</p>
                        )}
                        <Pagination page={activities} />
                    </article>
                </div>
                <aside className="care-card">
                    <h2>Care arrangement</h2>
                    <dl>
                        <div>
                            <dt>Care recipient</dt>
                            <dd>{a.elderly_name}</dd>
                        </div>
                        <div>
                            <dt>Family</dt>
                            <dd>{a.family_name}</dd>
                        </div>
                        <div>
                            <dt>Caregiver</dt>
                            <dd>{a.caregiver_name}</dd>
                        </div>
                        {elderly && (
                            <>
                                <div>
                                    <dt>Address</dt>
                                    <dd>{elderly.address}</dd>
                                </div>
                                <div>
                                    <dt>Emergency contact</dt>
                                    <dd>{elderly.emergency_contact}</dd>
                                </div>
                                <div>
                                    <dt>Supplied care instructions</dt>
                                    <dd>
                                        {elderly.care_instructions ||
                                            'No additional instructions recorded.'}
                                    </dd>
                                </div>
                            </>
                        )}
                    </dl>
                    <p className="care-note">
                        Factual care records support coordination. They are not
                        medical advice or an emergency alert.
                    </p>
                    {a.can_message && (
                        <Link
                            href={`/messages/${a.conversation_id}`}
                            className="care-button secondary full"
                        >
                            Open private conversation
                        </Link>
                    )}
                </aside>
            </div>
        </>
    );
}
