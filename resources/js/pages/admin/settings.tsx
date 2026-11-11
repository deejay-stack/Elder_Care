import { SubmitButton } from '@/components/care/submit-button';
import { useForm } from '@inertiajs/react';
import { Title, Field, Errors, Badge } from '@/components/care/ui';
type Catalog = {
    id: number;
    name: string;
    description: string | null;
    active: boolean;
};
function CatalogForm({ item, kind }: { item?: Catalog; kind: string }) {
    const form = useForm({
        id: item?.id ?? (null as number | null),
        kind,
        name: item?.name ?? '',
        description: item?.description ?? '',
        active: item?.active ?? true,
    });
    return (
        <form
            className="care-card care-form"
            onSubmit={(e) => {
                e.preventDefault();
                form.post('/admin/catalog', {
                    preserveScroll: true,
                    onSuccess: () => {
                        if (!item) form.reset();
                    },
                });
            }}
        >
            <h3>{item ? item.name : `Add ${kind}`}</h3>
            <Errors errors={form.errors} />
            <Field label={`${item ? 'Update' : 'New'} ${kind} name`}>
                <input
                    required
                    maxLength={100}
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                />
            </Field>
            <Field label="Description">
                <textarea
                    maxLength={500}
                    value={form.data.description}
                    onChange={(e) =>
                        form.setData('description', e.target.value)
                    }
                />
            </Field>
            <label className="care-check">
                <input
                    type="checkbox"
                    checked={form.data.active}
                    onChange={(e) => form.setData('active', e.target.checked)}
                />
                Active in the catalog
            </label>
            {item && <Badge status={item.active ? 'active' : 'inactive'} />}
            <SubmitButton
                processing={form.processing}
                className="care-button secondary"
                disabled={form.processing}
            >
                {item ? 'Save catalog entry' : `Add ${kind}`}
            </SubmitButton>
        </form>
    );
}
export default function Settings({
    services,
    skills,
    supportEmail,
}: {
    services: Catalog[];
    skills: Catalog[];
    supportEmail: string;
}) {
    const form = useForm({ support_email: supportEmail });
    return (
        <>
            <Title
                title="System settings"
                description="Manage the public support contact and nonmedical assistance catalog."
            />
            <form
                className="care-card care-form"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.put('/admin/settings', { preserveScroll: true });
                }}
            >
                <h2>Platform support contact</h2>
                <Errors errors={form.errors} />
                <Field label="Public support and privacy contact email">
                    <input
                        type="email"
                        value={form.data.support_email}
                        onChange={(e) =>
                            form.setData('support_email', e.target.value)
                        }
                    />
                </Field>
                <p>
                    Use an operator-monitored address before accepting real
                    personal information.
                </p>
                <SubmitButton
                    processing={form.processing}
                    className="care-button"
                    disabled={form.processing}
                >
                    Save support contact
                </SubmitButton>
            </form>
            <div className="care-section-bar">
                <h2>Assistance catalog</h2>
            </div>
            <div className="care-grid two">
                {services.map((s) => (
                    <CatalogForm item={s} kind="service" key={s.id} />
                ))}
                <CatalogForm kind="service" />
            </div>
            <div className="care-section-bar">
                <h2>Caregiver skills</h2>
            </div>
            <div className="care-grid two">
                {skills.map((s) => (
                    <CatalogForm item={s} kind="skill" key={s.id} />
                ))}
                <CatalogForm kind="skill" />
            </div>
        </>
    );
}
