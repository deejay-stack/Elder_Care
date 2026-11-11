import { SubmitButton } from '@/components/care/submit-button';
import { Link, useForm } from '@inertiajs/react';
import { Title, Field, Errors, Badge } from '@/components/care/ui';
import type { Elderly } from '@/types/care';
import { useState } from 'react';
import { ConfirmAction } from '@/components/care/confirm-action';
export default function ElderlyShow({
    profile: p,
    canEdit,
    canShare,
    access,
}: {
    profile: Elderly;
    canEdit: boolean;
    canShare: boolean;
    access: { id: number; name: string; permission: string }[];
}) {
    const share = useForm({ email: '', permission: 'view' });
    const archive = useForm({});
    const [confirm, setConfirm] = useState(false);
    return (
        <>
            <Title
                title={p.full_name}
                description="Authorized elderly-care information. Keep these details private."
                action={
                    canEdit && (
                        <Link
                            href={`/elderly/${p.id}/edit`}
                            className="care-button"
                        >
                            Edit profile
                        </Link>
                    )
                }
            />
            {p.archived_at && <Badge status="archived" />}
            <ConfirmAction
                open={confirm}
                onOpenChange={setConfirm}
                title="Archive this elderly profile?"
                description="The profile will be hidden from new care requests. Historical care records stay protected, and you can restore the profile later. Resolve active appointments first."
                action="Archive profile"
                processing={archive.processing}
                onConfirm={() =>
                    archive.post(`/elderly/${p.id}/archive`, {
                        onSuccess: () => setConfirm(false),
                        onError: () => setConfirm(false),
                    })
                }
            />
            <div className="care-details">
                <article className="care-card">
                    <dl>
                        <div>
                            <dt>Date of birth</dt>
                            <dd>{p.date_of_birth.slice(0, 10)}</dd>
                        </div>
                        <div>
                            <dt>Care arrangement address</dt>
                            <dd>{p.address}</dd>
                        </div>
                        <div>
                            <dt>Emergency contact</dt>
                            <dd>{p.emergency_contact}</dd>
                        </div>
                        <div>
                            <dt>Care instructions</dt>
                            <dd>
                                {p.care_instructions ||
                                    'No additional instructions recorded.'}
                            </dd>
                        </div>
                        <div>
                            <dt>Assistance needed</dt>
                            <dd>{p.needs?.map((n) => n.name).join(', ')}</dd>
                        </div>
                    </dl>
                    {canEdit && (
                        <>
                            <Errors errors={archive.errors} />
                            <div className="care-actions">
                                <SubmitButton
                                    processing={archive.processing}
                                    className="care-button secondary"
                                    disabled={archive.processing}
                                    onClick={() =>
                                        p.archived_at
                                            ? archive.post(
                                                  `/elderly/${p.id}/archive`,
                                              )
                                            : setConfirm(true)
                                    }
                                >
                                    {p.archived_at
                                        ? 'Restore profile'
                                        : 'Archive profile'}
                                </SubmitButton>
                            </div>
                        </>
                    )}
                </article>
                {canShare && (
                    <aside className="care-card">
                        <h2>Authorized family access</h2>
                        <p>
                            Grant access only with the appropriate permission.
                            View access includes relevant care activities; edit
                            access also permits arranging care.
                        </p>
                        {access.map((a) => (
                            <p key={a.id}>
                                <strong>{a.name}</strong> · {a.permission}
                            </p>
                        ))}
                        <form
                            className="care-form"
                            style={{ marginTop: 20 }}
                            onSubmit={(e) => {
                                e.preventDefault();
                                share.post(`/elderly/${p.id}/access`, {
                                    preserveScroll: true,
                                });
                            }}
                        >
                            <Errors errors={share.errors} />
                            <Field label="Verified family account email">
                                <input
                                    type="email"
                                    required
                                    value={share.data.email}
                                    onChange={(e) =>
                                        share.setData('email', e.target.value)
                                    }
                                />
                            </Field>
                            <Field label="Access permission">
                                <select
                                    value={share.data.permission}
                                    onChange={(e) =>
                                        share.setData(
                                            'permission',
                                            e.target.value,
                                        )
                                    }
                                >
                                    <option value="view">
                                        View care records
                                    </option>
                                    <option value="edit">
                                        Edit and arrange care
                                    </option>
                                    <option value="revoke">
                                        Revoke access
                                    </option>
                                </select>
                            </Field>
                            <SubmitButton
                                processing={share.processing}
                                className="care-button secondary"
                                disabled={share.processing}
                            >
                                Update family access
                            </SubmitButton>
                        </form>
                    </aside>
                )}
            </div>
        </>
    );
}
