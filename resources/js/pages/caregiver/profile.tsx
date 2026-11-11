import { SubmitButton } from '@/components/care/submit-button';
import { useForm } from '@inertiajs/react';
import { Title, Field, Errors, Badge } from '@/components/care/ui';
import type { Option } from '@/types/care';
import QualificationForm from '@/components/care/qualification-form';
type Profile = {
    id: number;
    biography: string | null;
    service_area: string | null;
    years_experience: number;
    review_status: string;
    skills: number[];
    services: number[];
};
type Credential = {
    id: number;
    title: string;
    issuer: string;
    status: string;
    original_name: string;
};
export default function MyProfile({
    profile: p,
    skills,
    services,
    credentials,
    lastReview,
}: {
    profile: Profile;
    skills: Option[];
    services: Option[];
    credentials: Credential[];
    lastReview: { decision: string; notes: string } | null;
}) {
    const form = useForm({
        biography: p.biography ?? '',
        service_area: p.service_area ?? '',
        years_experience: p.years_experience,
        skills: p.skills,
        services: p.services,
        photo: null as File | null,
    });
    const upload = useForm({
        title: '',
        issuer: '',
        document: null as File | null,
    });
    return (
        <>
            <Title
                title="My professional profile"
                description="Help families understand your experience, the support you offer and your qualifications."
            />
            <div className="care-note">
                Review status: <Badge status={p.review_status} />
                <p>
                    Professional profile changes and new credentials require
                    administrative review before appearing in search.
                </p>
                {lastReview && (
                    <p>
                        <strong>Latest decision:</strong> {lastReview.notes}
                    </p>
                )}
            </div>
            <form
                className="care-card care-form"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.post('/caregiver/profile', {
                        forceFormData: true,
                        preserveScroll: true,
                    });
                }}
            >
                <Errors errors={form.errors} />
                <Field
                    label="Professional introduction"
                    error={form.errors.biography}
                >
                    <textarea
                        required
                        minLength={20}
                        maxLength={2000}
                        value={form.data.biography}
                        onChange={(e) =>
                            form.setData('biography', e.target.value)
                        }
                        placeholder="Tell families about your experience and approach to nonmedical care."
                    />
                </Field>
                <div className="care-form-grid">
                    <Field
                        label="Service area in Bohol"
                        error={form.errors.service_area}
                    >
                        <input
                            required
                            value={form.data.service_area}
                            onChange={(e) =>
                                form.setData('service_area', e.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Years of relevant experience"
                        error={form.errors.years_experience}
                    >
                        <input
                            type="number"
                            min="0"
                            max="80"
                            required
                            value={form.data.years_experience}
                            onChange={(e) =>
                                form.setData(
                                    'years_experience',
                                    Number(e.target.value),
                                )
                            }
                        />
                    </Field>
                </div>
                <Field
                    label="Profile photo (JPEG or PNG, up to 2 MB)"
                    error={form.errors.photo}
                >
                    <input
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={(e) =>
                            form.setData('photo', e.target.files?.[0] ?? null)
                        }
                    />
                </Field>
                <fieldset>
                    <legend>Relevant skills</legend>
                    {skills.map((s) => (
                        <label key={s.id} className="care-check">
                            <input
                                type="checkbox"
                                checked={form.data.skills.includes(s.id)}
                                onChange={(e) =>
                                    form.setData(
                                        'skills',
                                        e.target.checked
                                            ? [...form.data.skills, s.id]
                                            : form.data.skills.filter(
                                                  (id) => id !== s.id,
                                              ),
                                    )
                                }
                            />
                            {s.name}
                        </label>
                    ))}
                </fieldset>
                <fieldset>
                    <legend>Assistance offered</legend>
                    {services.map((s) => (
                        <label key={s.id} className="care-check">
                            <input
                                type="checkbox"
                                checked={form.data.services.includes(s.id)}
                                onChange={(e) =>
                                    form.setData(
                                        'services',
                                        e.target.checked
                                            ? [...form.data.services, s.id]
                                            : form.data.services.filter(
                                                  (id) => id !== s.id,
                                              ),
                                    )
                                }
                            />
                            {s.name}
                        </label>
                    ))}
                </fieldset>
                <SubmitButton
                    processing={form.processing}
                    className="care-button"
                    disabled={form.processing}
                >
                    {form.processing ? 'Saving…' : 'Save professional profile'}
                </SubmitButton>
            </form>
            <div className="care-section-bar">
                <h2 id="qualifications" tabIndex={-1}>
                    Qualifications and credentials
                </h2>
            </div>
            <div className="care-record-list">
                {credentials.map((c) => (
                    <article className="care-card" key={c.id}>
                        <h3>{c.title}</h3>
                        <p>{c.issuer}</p>
                        <Badge status={c.status} />
                        <div className="care-actions">
                            <a href={`/credentials/${c.id}/download`}>
                                Download submitted document
                            </a>
                        </div>
                        <QualificationForm credential={c} />
                    </article>
                ))}
            </div>
            <form
                className="care-card care-form"
                style={{ marginTop: 24 }}
                onSubmit={(e) => {
                    e.preventDefault();
                    upload.post('/caregiver/credentials', {
                        forceFormData: true,
                        preserveScroll: true,
                        onSuccess: () => upload.reset(),
                    });
                }}
            >
                <h2>Submit a credential privately</h2>
                <p>
                    Only your account and authorized administrators can download
                    these files. Accepted files: PDF, JPEG or PNG, up to 5 MB.
                </p>
                <Errors errors={upload.errors} />
                <Field
                    label="Qualification or certification title"
                    error={upload.errors.title}
                >
                    <input
                        required
                        value={upload.data.title}
                        onChange={(e) =>
                            upload.setData('title', e.target.value)
                        }
                    />
                </Field>
                <Field
                    label="Issuing organization"
                    error={upload.errors.issuer}
                >
                    <input
                        required
                        value={upload.data.issuer}
                        onChange={(e) =>
                            upload.setData('issuer', e.target.value)
                        }
                    />
                </Field>
                <Field
                    label="Supporting credential document"
                    error={upload.errors.document}
                >
                    <input
                        type="file"
                        accept="application/pdf,image/jpeg,image/png"
                        required
                        onChange={(e) =>
                            upload.setData(
                                'document',
                                e.target.files?.[0] ?? null,
                            )
                        }
                    />
                </Field>
                <SubmitButton
                    processing={upload.processing}
                    className="care-button"
                    disabled={upload.processing}
                >
                    {upload.processing
                        ? 'Uploading…'
                        : 'Submit credential for review'}
                </SubmitButton>
            </form>
        </>
    );
}
