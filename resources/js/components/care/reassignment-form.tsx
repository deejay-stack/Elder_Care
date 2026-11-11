import { SubmitButton } from '@/components/care/submit-button';
import { useForm } from '@inertiajs/react';
import { Field, Errors } from '@/components/care/ui';
import type { Option } from '@/types/care';
import { useState } from 'react';
import { ConfirmAction } from '@/components/care/confirm-action';

export default function ReassignmentForm({
    requestId,
    caregivers,
}: {
    requestId: number;
    caregivers: Option[];
}) {
    const form = useForm({ caregiver_profile_id: '', reason: '' });
    const [confirm, setConfirm] = useState(false);
    return (
        <section className="care-card" style={{ marginTop: 25 }}>
            <h2>Administrative caregiver assignment</h2>
            <p>
                A replacement request cancels the existing arrangement and
                creates a new request for the replacement caregiver to review.
                The original conversation remains restricted to its original
                participants.
            </p>
            <form
                className="care-form"
                style={{ marginTop: 20 }}
                onSubmit={(e) => {
                    e.preventDefault();
                    setConfirm(true);
                }}
            >
                <Errors errors={form.errors} />
                <Field label="Replacement caregiver">
                    <select
                        required
                        value={form.data.caregiver_profile_id}
                        onChange={(e) =>
                            form.setData('caregiver_profile_id', e.target.value)
                        }
                    >
                        <option value="">Choose an eligible caregiver</option>
                        {caregivers.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Assignment reason">
                    <textarea
                        required
                        minLength={10}
                        maxLength={1000}
                        value={form.data.reason}
                        onChange={(e) => form.setData('reason', e.target.value)}
                    />
                </Field>
                <SubmitButton
                    processing={form.processing}
                    className="care-button"
                    disabled={form.processing || !caregivers.length}
                >
                    Request replacement assignment
                </SubmitButton>
            </form>
            <ConfirmAction
                open={confirm}
                onOpenChange={setConfirm}
                title="Replace this caregiver assignment?"
                description="The existing arrangement will be cancelled. A new request will be sent to the replacement caregiver, who must accept before a new appointment is confirmed."
                action="Confirm replacement"
                processing={form.processing}
                onConfirm={() =>
                    form.post(`/admin/requests/${requestId}/reassign`, {
                        onSuccess: () => setConfirm(false),
                        onError: () => setConfirm(false),
                    })
                }
            />
        </section>
    );
}
