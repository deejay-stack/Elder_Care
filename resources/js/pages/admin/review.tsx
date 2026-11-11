import { SubmitButton } from '@/components/care/submit-button';
import { useForm } from '@inertiajs/react';
import { Title, Field, Errors, Badge } from '@/components/care/ui';
import { weekdays, careTime } from '@/lib/care';
import type { Option } from '@/types/care';
import { useState } from 'react';
import { ConfirmAction } from '@/components/care/confirm-action';
type Profile = {
    id: number;
    biography: string | null;
    service_area: string | null;
    years_experience: number;
    review_status: string;
    is_demo: boolean;
    user: { name: string; email: string; status: string } | null;
    skills: Option[];
    services: Option[];
    availability: { weekday: number; starts_at: string; ends_at: string }[];
    credentials: {
        id: number;
        title: string;
        issuer: string;
        status: string;
    }[];
    verifications: {
        id: number;
        decision: string;
        notes: string;
        created_at: string;
        reviewer: { name: string } | null;
    }[];
};
export default function Review({ profile: p }: { profile: Profile }) {
    const form = useForm({
        decision: 'approved',
        notes: '',
        review_confirmed: false,
    });
    const [confirm, setConfirm] = useState(false);
    const submit = () =>
        form.post(`/admin/caregivers/${p.id}/review`, {
            preserveScroll: true,
            onSuccess: () => setConfirm(false),
            onError: () => setConfirm(false),
        });
    return (
        <>
            <Title
                title={`Review ${p.user?.name ?? 'deactivated caregiver'}`}
                description="Check submitted information and supporting documents before recording a decision."
            />
            <ConfirmAction
                open={confirm}
                onOpenChange={setConfirm}
                title="Confirm this review decision?"
                description="This decision changes public search eligibility and notifies the caregiver. Existing appointments are not automatically cancelled; review ongoing arrangements separately."
                action="Confirm review decision"
                processing={form.processing}
                onConfirm={submit}
            />
            <div className="care-details">
                <div>
                    <article className="care-card">
                        <Badge status={p.review_status} />
                        {p.is_demo && (
                            <p className="care-note">
                                Fictional development record. Do not treat this
                                as an actual reviewed professional.
                            </p>
                        )}
                        <dl style={{ marginTop: 20 }}>
                            <div>
                                <dt>Account</dt>
                                <dd>
                                    {p.user?.email} · {p.user?.status}
                                </dd>
                            </div>
                            <div>
                                <dt>Professional introduction</dt>
                                <dd>{p.biography || 'Not yet supplied'}</dd>
                            </div>
                            <div>
                                <dt>Service area and experience</dt>
                                <dd>
                                    {p.service_area || 'Not yet supplied'} ·{' '}
                                    {p.years_experience} years reported
                                </dd>
                            </div>
                            <div>
                                <dt>Skills</dt>
                                <dd>
                                    {p.skills.map((s) => s.name).join(', ') ||
                                        'None supplied'}
                                </dd>
                            </div>
                            <div>
                                <dt>Assistance offered</dt>
                                <dd>
                                    {p.services.map((s) => s.name).join(', ') ||
                                        'None supplied'}
                                </dd>
                            </div>
                            <div>
                                <dt>Available hours (Philippine time)</dt>
                                <dd>
                                    {p.availability.map((a) => (
                                        <p key={a.weekday}>
                                            {weekdays[a.weekday]}{' '}
                                            {a.starts_at.slice(0, 5)}–
                                            {a.ends_at.slice(0, 5)}
                                        </p>
                                    ))}
                                </dd>
                            </div>
                        </dl>
                        <h2 style={{ marginTop: 25 }}>
                            Private credential documents
                        </h2>
                        {p.credentials.length ? (
                            p.credentials.map((c) => (
                                <div className="care-activity" key={c.id}>
                                    <h3>{c.title}</h3>
                                    <p>{c.issuer}</p>
                                    <Badge status={c.status} />
                                    <div className="care-actions">
                                        <a
                                            href={`/credentials/${c.id}/download`}
                                        >
                                            Download for authorized review
                                        </a>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p>No credentials submitted.</p>
                        )}
                    </article>
                    <article className="care-card" style={{ marginTop: 25 }}>
                        <h2>Verification history</h2>
                        {p.verifications.map((v) => (
                            <div className="care-activity" key={v.id}>
                                <Badge status={v.decision} />
                                <p>{v.notes}</p>
                                <small>
                                    {v.reviewer?.name ?? 'Former reviewer'} ·{' '}
                                    {careTime(v.created_at)}
                                </small>
                            </div>
                        ))}
                    </article>
                </div>
                <aside className="care-card">
                    <h2>Record review decision</h2>
                    <form
                        className="care-form"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (form.data.decision !== 'approved')
                                setConfirm(true);
                            else submit();
                        }}
                    >
                        <Errors errors={form.errors} />
                        <Field
                            label="Review decision"
                            error={form.errors.decision}
                        >
                            <select
                                value={form.data.decision}
                                onChange={(e) =>
                                    form.setData('decision', e.target.value)
                                }
                            >
                                <option value="approved">
                                    Approve professional profile
                                </option>
                                <option value="rejected">
                                    Reject application
                                </option>
                                <option value="suspended">
                                    Suspend public profile
                                </option>
                            </select>
                        </Field>
                        <Field
                            label="Review notes and reason"
                            error={form.errors.notes}
                        >
                            <textarea
                                required
                                minLength={10}
                                maxLength={2000}
                                value={form.data.notes}
                                onChange={(e) =>
                                    form.setData('notes', e.target.value)
                                }
                            />
                        </Field>
                        {form.data.decision === 'approved' && (
                            <label className="care-check">
                                <input
                                    type="checkbox"
                                    required
                                    checked={form.data.review_confirmed}
                                    onChange={(e) =>
                                        form.setData(
                                            'review_confirmed',
                                            e.target.checked,
                                        )
                                    }
                                />
                                <span>
                                    I have reviewed the supplied professional
                                    information and credential documents.
                                </span>
                            </label>
                        )}
                        <SubmitButton
                            processing={form.processing}
                            className="care-button"
                            disabled={form.processing}
                        >
                            Save review decision
                        </SubmitButton>
                    </form>
                </aside>
            </div>
        </>
    );
}
