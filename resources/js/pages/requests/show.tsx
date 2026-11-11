import { SubmitButton } from '@/components/care/submit-button';
import { useForm, Link } from '@inertiajs/react';
import { Title, Badge, Field, Errors } from '@/components/care/ui';
import { careTime } from '@/lib/care';
import type { Booking, Appointment } from '@/types/care';
import ReassignmentForm from '@/components/care/reassignment-form';
import type { Option } from '@/types/care';
import { useState } from 'react';
import { ConfirmAction } from '@/components/care/confirm-action';
const labels: Record<string, string> = {
    accept: 'Accept request',
    decline: 'Decline request',
    cancel: 'Cancel request',
    start: 'Start appointment',
    complete: 'Complete appointment',
    reschedule: 'Request a new time',
    approve_reschedule: 'Approve proposed time',
    reject_reschedule: 'Keep current time',
};
function TransitionForm({
    booking,
    actions,
}: {
    booking: Booking;
    actions: string[];
}) {
    const form = useForm({
        action: actions[0],
        reason: '',
        starts_at: '',
        ends_at: '',
    });
    const [confirm, setConfirm] = useState(false);
    const submit = () =>
        form.patch(`/requests/${booking.id}`, {
            preserveScroll: true,
            onSuccess: () => setConfirm(false),
            onError: () => setConfirm(false),
        });
    return (
        <form
            className="care-form"
            onSubmit={(e) => {
                e.preventDefault();
                if (
                    ['cancel', 'decline', 'complete'].includes(form.data.action)
                )
                    setConfirm(true);
                else submit();
            }}
        >
            <Errors errors={form.errors} />
            <Field label="Choose an action" error={form.errors.action}>
                <select
                    value={form.data.action}
                    onChange={(e) => form.setData('action', e.target.value)}
                >
                    {actions.map((a) => (
                        <option key={a} value={a}>
                            {labels[a]}
                        </option>
                    ))}
                </select>
            </Field>
            {form.data.action === 'reschedule' && (
                <>
                    <Field
                        label="Proposed start (Philippine time)"
                        error={form.errors.starts_at}
                    >
                        <input
                            type="datetime-local"
                            required
                            value={form.data.starts_at}
                            onChange={(e) =>
                                form.setData('starts_at', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Proposed end (Philippine time)"
                        error={form.errors.ends_at}
                    >
                        <input
                            type="datetime-local"
                            required
                            value={form.data.ends_at}
                            onChange={(e) =>
                                form.setData('ends_at', e.target.value)
                            }
                        />
                    </Field>
                </>
            )}
            <Field
                label="Reason or coordination note"
                error={form.errors.reason}
            >
                <textarea
                    required={[
                        'cancel',
                        'decline',
                        'reschedule',
                        'reject_reschedule',
                    ].includes(form.data.action)}
                    maxLength={1000}
                    value={form.data.reason}
                    onChange={(e) => form.setData('reason', e.target.value)}
                />
            </Field>
            <SubmitButton
                processing={form.processing}
                className={`care-button ${['cancel', 'decline'].includes(form.data.action) ? 'danger' : ''}`}
                disabled={form.processing}
            >
                {form.processing ? 'Updating…' : labels[form.data.action]}
            </SubmitButton>
            <ConfirmAction
                open={confirm}
                onOpenChange={setConfirm}
                title={
                    form.data.action === 'cancel'
                        ? 'Cancel this care request?'
                        : form.data.action === 'decline'
                          ? 'Decline this request?'
                          : 'Complete this appointment?'
                }
                description={
                    form.data.action === 'cancel'
                        ? 'The confirmed time will be released and both participants will receive an update. This request cannot be reopened.'
                        : form.data.action === 'decline'
                          ? 'The family will be notified. This request will not become an appointment.'
                          : 'Review your care notes first. Completion ends activity recording and access to the private elderly profile for this assignment.'
                }
                action={labels[form.data.action] ?? 'Confirm change'}
                onConfirm={submit}
                processing={form.processing}
            />
        </form>
    );
}
export default function RequestShow({
    booking: b,
    appointment: a,
    actions,
    canReassign,
    replacementCaregivers,
}: {
    booking: Booking;
    appointment: Appointment | null;
    actions: string[];
    canReassign: boolean;
    replacementCaregivers: Option[];
}) {
    return (
        <>
            <Title
                title={`Care request #${b.id}`}
                description="Review the agreed support and current request status."
            />
            <div className="care-details">
                <article className="care-card">
                    <Badge status={b.status} />
                    <h2 style={{ marginTop: 18 }}>{b.service}</h2>
                    <dl>
                        <div>
                            <dt>Family</dt>
                            <dd>{b.family_name}</dd>
                        </div>
                        <div>
                            <dt>Caregiver</dt>
                            <dd>{b.caregiver_name}</dd>
                        </div>
                        <div>
                            <dt>Care recipient</dt>
                            <dd>{b.elderly_name}</dd>
                        </div>
                        <div>
                            <dt>Requested / confirmed time</dt>
                            <dd>
                                {careTime(b.starts_at)}
                                <br />
                                until {careTime(b.ends_at)}
                            </dd>
                        </div>
                        <div>
                            <dt>Requested support</dt>
                            <dd>{b.requirements}</dd>
                        </div>
                    </dl>
                    {a?.proposed_start && (
                        <div className="care-note">
                            <strong>A new time is awaiting review.</strong>
                            <p>
                                {careTime(a.proposed_start)} until{' '}
                                {careTime(a.proposed_end!)}
                            </p>
                            <p>
                                The current confirmed time is retained until the
                                change is approved.
                            </p>
                        </div>
                    )}
                    {b.status_reason && (
                        <p className="care-note">
                            Latest coordination reason: {b.status_reason}
                        </p>
                    )}
                    <div className="care-actions">
                        {b.appointment_id && (
                            <Link
                                className="care-button secondary"
                                href={`/appointments/${b.appointment_id}`}
                            >
                                Appointment & care activities
                            </Link>
                        )}
                        {b.can_message && (
                            <Link
                                className="care-button secondary"
                                href={`/messages/${b.conversation_id}`}
                            >
                                Open private conversation
                            </Link>
                        )}
                    </div>
                </article>
                {actions.length > 0 && (
                    <aside className="care-card">
                        <h2>Manage this request</h2>
                        <TransitionForm
                            key={`${b.id}-${b.status}`}
                            booking={b}
                            actions={actions}
                        />
                    </aside>
                )}
            </div>
            {canReassign && (
                <ReassignmentForm
                    requestId={b.id}
                    caregivers={replacementCaregivers}
                />
            )}
        </>
    );
}
