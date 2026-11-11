import { SubmitButton } from '@/components/care/submit-button';
import { useForm, Link } from '@inertiajs/react';
import { Title, Field, Errors, Empty } from '@/components/care/ui';
import type { Option } from '@/types/care';
import { BookingSchedule } from '@/components/care/booking-schedule';
export default function CreateRequest({
    caregiver,
    elderlyProfiles,
    services,
    submissionToken,
}: {
    caregiver: Option;
    elderlyProfiles: { id: number; full_name: string }[];
    services: Option[];
    submissionToken: string;
}) {
    const form = useForm({
        caregiver_profile_id: caregiver.id,
        elderly_profile_id: '',
        care_service_id: '',
        requirements: '',
        starts_at: '',
        ends_at: '',
        submission_token: submissionToken,
    });
    return (
        <>
            <Title
                title={`Request care with ${caregiver.name}`}
                description="Share your needs and a preferred schedule. The caregiver will review the request before an appointment is confirmed."
            />
            {!elderlyProfiles.length ? (
                <Empty
                    title="Add an elderly profile first."
                    description="A private beneficiary profile is needed before arranging care."
                    href="/elderly/create"
                    action="Add elderly profile"
                />
            ) : (
                <form
                    className="care-card care-form"
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post('/requests');
                    }}
                >
                    <Errors errors={form.errors} />
                    <Field
                        label="Elderly family member"
                        error={form.errors.elderly_profile_id}
                    >
                        <select
                            required
                            value={form.data.elderly_profile_id}
                            onChange={(e) =>
                                form.setData(
                                    'elderly_profile_id',
                                    e.target.value,
                                )
                            }
                        >
                            <option value="">Choose a profile</option>
                            {elderlyProfiles.map((p) => (
                                <option value={p.id} key={p.id}>
                                    {p.full_name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field
                        label="Type of assistance"
                        error={form.errors.care_service_id}
                    >
                        <select
                            required
                            value={form.data.care_service_id}
                            onChange={(e) =>
                                form.setData('care_service_id', e.target.value)
                            }
                        >
                            <option value="">Choose assistance</option>
                            {services.map((s) => (
                                <option value={s.id} key={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field
                        label="Care requirements and practical details"
                        error={form.errors.requirements}
                    >
                        <textarea
                            required
                            minLength={10}
                            maxLength={4000}
                            value={form.data.requirements}
                            onChange={(e) =>
                                form.setData('requirements', e.target.value)
                            }
                        />
                    </Field>
                    <BookingSchedule
                        caregiverId={caregiver.id}
                        elderlyId={form.data.elderly_profile_id}
                        startsAt={form.data.starts_at}
                        onSelect={(slot) => {
                            form.setData((data) => ({
                                ...data,
                                starts_at: slot.starts_at,
                                ends_at: slot.ends_at,
                            }));
                        }}
                    />
                    <h2>Requested start and end time</h2>
                    <p className="care-note">
                        Use a suggested time above or enter the exact time you
                        need. Your request is confirmed only after caregiver
                        acceptance.
                    </p>
                    <div className="care-form-grid">
                        <Field
                            label="Preferred start (Philippine time)"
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
                            label="Preferred end (Philippine time)"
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
                    </div>
                    <p className="care-note">
                        Choose hours within one Philippine calendar day.
                        Availability is checked when you submit and when the
                        caregiver accepts.
                    </p>
                    <div className="care-actions">
                        <SubmitButton
                            processing={form.processing}
                            className="care-button"
                            disabled={form.processing}
                        >
                            {form.processing
                                ? 'Submitting…'
                                : 'Submit care request'}
                        </SubmitButton>
                        <Link href={`/caregivers/${caregiver.id}`}>
                            Back to caregiver profile
                        </Link>
                    </div>
                </form>
            )}
        </>
    );
}
