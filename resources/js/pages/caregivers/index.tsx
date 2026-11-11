import { SubmitButton } from '@/components/care/submit-button';
import { Link, useForm } from '@inertiajs/react';
import {
    Title,
    CaregiverTile,
    Empty,
    Field,
    Errors,
    Pagination,
} from '@/components/care/ui';
import type { CaregiverCard, Option, Paginated } from '@/types/care';
export default function Directory({
    caregivers,
    filters,
    skills,
    services,
}: {
    caregivers: Paginated<CaregiverCard>;
    filters: Record<string, string>;
    skills: Option[];
    services: Option[];
}) {
    const form = useForm({
        q: filters.q ?? '',
        area: filters.area ?? '',
        skill: filters.skill ?? '',
        service: filters.service ?? '',
        experience: filters.experience ?? '',
        qualification: filters.qualification ?? '',
        date: filters.date ?? '',
        from: filters.from ?? '09:00',
        to: filters.to ?? '17:00',
    });
    return (
        <>
            <Title
                title="Find the right support."
                description="Explore active caregiver profiles reviewed by a platform administrator. Confirm suitability and practical details before arranging care."
            />
            <form
                className="care-card care-filters"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.get('/caregivers', { preserveState: true });
                }}
            >
                <Field label="Caregiver name">
                    <input
                        value={form.data.q}
                        onChange={(e) => form.setData('q', e.target.value)}
                        placeholder="Search by name"
                    />
                </Field>
                <Field label="Area in Bohol">
                    <input
                        value={form.data.area}
                        onChange={(e) => form.setData('area', e.target.value)}
                        placeholder="Town or service area"
                    />
                </Field>
                <Field label="Type of assistance">
                    <select
                        value={form.data.service}
                        onChange={(e) =>
                            form.setData('service', e.target.value)
                        }
                    >
                        <option value="">All services</option>
                        {services.map((s) => (
                            <option key={s.id} value={s.id}>
                                {s.name}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Skill">
                    <select
                        value={form.data.skill}
                        onChange={(e) => form.setData('skill', e.target.value)}
                    >
                        <option value="">All skills</option>
                        {skills.map((s) => (
                            <option key={s.id} value={s.id}>
                                {s.name}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Minimum years of experience">
                    <input
                        type="number"
                        min="0"
                        max="80"
                        value={form.data.experience}
                        onChange={(e) =>
                            form.setData('experience', e.target.value)
                        }
                    />
                </Field>
                <Field label="Qualification">
                    <input
                        value={form.data.qualification}
                        onChange={(e) =>
                            form.setData('qualification', e.target.value)
                        }
                        placeholder="Reviewed qualification"
                    />
                </Field>
                <Field label="Available date">
                    <input
                        type="date"
                        value={form.data.date}
                        onChange={(e) => form.setData('date', e.target.value)}
                    />
                </Field>
                <Field label="From (Philippine time)">
                    <input
                        type="time"
                        value={form.data.from}
                        onChange={(e) => form.setData('from', e.target.value)}
                    />
                </Field>
                <Field label="Until (Philippine time)">
                    <input
                        type="time"
                        value={form.data.to}
                        onChange={(e) => form.setData('to', e.target.value)}
                    />
                </Field>
                <div className="care-actions">
                    <SubmitButton
                        processing={form.processing}
                        className="care-button"
                        disabled={form.processing}
                    >
                        {form.processing ? 'Searching…' : 'Search caregivers'}
                    </SubmitButton>
                    <Link href="/caregivers">Clear filters</Link>
                </div>
            </form>
            <Errors errors={form.errors} />
            <p role="status" style={{ marginBottom: 20 }}>
                {caregivers.total ?? caregivers.data.length} matching caregiver
                profiles
            </p>
            {caregivers.data.length ? (
                <div className="care-grid">
                    {caregivers.data.map((c) => (
                        <CaregiverTile key={c.id} caregiver={c} />
                    ))}
                </div>
            ) : (
                <Empty
                    title="No caregivers match these choices."
                    description="Try another area, skill or available time. Only approved, active profiles appear in the directory."
                    href="/caregivers"
                    action="Reset search"
                />
            )}
            <Pagination page={caregivers} />
        </>
    );
}
