import { SubmitButton } from '@/components/care/submit-button';
import { useForm } from '@inertiajs/react';
import { Errors, Field } from '@/components/care/ui';

export default function QualificationForm({
    credential,
}: {
    credential: { id: number; title: string; issuer: string };
}) {
    const form = useForm({
        title: credential.title,
        issuer: credential.issuer,
    });
    return (
        <details style={{ marginTop: 15 }}>
            <summary style={{ cursor: 'pointer' }}>
                Update qualification details
            </summary>
            <form
                className="care-form"
                style={{ marginTop: 15 }}
                onSubmit={(e) => {
                    e.preventDefault();
                    form.patch(`/caregiver/credentials/${credential.id}`, {
                        preserveScroll: true,
                    });
                }}
            >
                <Errors errors={form.errors} />
                <Field label="Updated qualification title">
                    <input
                        required
                        value={form.data.title}
                        onChange={(e) => form.setData('title', e.target.value)}
                    />
                </Field>
                <Field label="Updated issuing organization">
                    <input
                        required
                        value={form.data.issuer}
                        onChange={(e) => form.setData('issuer', e.target.value)}
                    />
                </Field>
                <p>
                    Changes require administrative re-verification. Submit a new
                    document below when supporting evidence has changed.
                </p>
                <SubmitButton
                    processing={form.processing}
                    className="care-button secondary"
                    disabled={form.processing}
                >
                    Save qualification details
                </SubmitButton>
            </form>
        </details>
    );
}
