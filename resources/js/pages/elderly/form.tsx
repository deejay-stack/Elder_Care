import { SubmitButton } from '@/components/care/submit-button';
import { useForm } from '@inertiajs/react';
import { Title, Field, Errors } from '@/components/care/ui';
import type { Elderly, Option } from '@/types/care';
export default function ElderlyForm({
    profile,
    services,
}: {
    profile: Elderly | null;
    services: Option[];
}) {
    const form = useForm({
        full_name: profile?.full_name ?? '',
        date_of_birth: profile?.date_of_birth ?? '',
        address: profile?.address ?? '',
        emergency_contact: profile?.emergency_contact ?? '',
        care_instructions: profile?.care_instructions ?? '',
        care_needs: profile?.care_needs ?? ([] as number[]),
        permission_confirmed: false,
    });
    return (
        <>
            <Title
                title={
                    profile
                        ? 'Update elderly profile'
                        : 'Add an elderly profile'
                }
                description="Share only the information needed for an authorized care arrangement."
            />
            <form
                className="care-card care-form"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.submit(
                        profile ? 'put' : 'post',
                        profile ? `/elderly/${profile.id}` : '/elderly',
                    );
                }}
            >
                <Errors errors={form.errors} />
                <div className="care-form-grid">
                    <Field label="Full name" error={form.errors.full_name}>
                        <input
                            required
                            value={form.data.full_name}
                            onChange={(e) =>
                                form.setData('full_name', e.target.value)
                            }
                            autoComplete="off"
                        />
                    </Field>
                    <Field
                        label="Date of birth"
                        error={form.errors.date_of_birth}
                    >
                        <input
                            type="date"
                            required
                            value={form.data.date_of_birth}
                            onChange={(e) =>
                                form.setData('date_of_birth', e.target.value)
                            }
                        />
                    </Field>
                </div>
                <Field
                    label="Address for the care arrangement"
                    error={form.errors.address}
                >
                    <textarea
                        required
                        value={form.data.address}
                        onChange={(e) =>
                            form.setData('address', e.target.value)
                        }
                    />
                </Field>
                <Field
                    label="Emergency contact name and phone number"
                    error={form.errors.emergency_contact}
                >
                    <textarea
                        required
                        value={form.data.emergency_contact}
                        onChange={(e) =>
                            form.setData('emergency_contact', e.target.value)
                        }
                    />
                </Field>
                <fieldset>
                    <legend>Assistance needed</legend>
                    {services.map((s) => (
                        <label className="care-check" key={s.id}>
                            <input
                                type="checkbox"
                                checked={form.data.care_needs.includes(s.id)}
                                onChange={(e) =>
                                    form.setData(
                                        'care_needs',
                                        e.target.checked
                                            ? [...form.data.care_needs, s.id]
                                            : form.data.care_needs.filter(
                                                  (id) => id !== s.id,
                                              ),
                                    )
                                }
                            />
                            {s.name}
                        </label>
                    ))}
                </fieldset>
                <Field
                    label="Relevant care instructions (optional)"
                    error={form.errors.care_instructions}
                >
                    <textarea
                        value={form.data.care_instructions}
                        onChange={(e) =>
                            form.setData('care_instructions', e.target.value)
                        }
                        placeholder="Practical instructions and preferences supplied by an authorized person"
                    />
                </Field>
                {!profile && (
                    <label className="care-check">
                        <input
                            type="checkbox"
                            required
                            checked={form.data.permission_confirmed}
                            onChange={(e) =>
                                form.setData(
                                    'permission_confirmed',
                                    e.target.checked,
                                )
                            }
                        />
                        <span>
                            I am authorized to share this information for care
                            coordination and have reviewed the privacy notice.
                        </span>
                    </label>
                )}
                <SubmitButton
                    processing={form.processing}
                    className="care-button"
                    disabled={form.processing}
                >
                    {form.processing ? 'Saving…' : 'Save elderly profile'}
                </SubmitButton>
            </form>
        </>
    );
}
