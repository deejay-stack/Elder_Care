import { SubmitButton } from '@/components/care/submit-button';
import { useForm, usePage } from '@inertiajs/react';
import { Title, Field, Errors, Badge, Pagination } from '@/components/care/ui';
import type { Paginated } from '@/types/care';
import { useState } from 'react';
import { ConfirmAction } from '@/components/care/confirm-action';
type Account = {
    id: number;
    name: string;
    email: string;
    role: string;
    status: string;
};
function AccountRow({ account: u }: { account: Account }) {
    const { auth } = usePage().props;
    const form = useForm({ status: u.status, reason: '' });
    const [confirm, setConfirm] = useState(false);
    const submit = () =>
        form.patch(`/admin/users/${u.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('reason');
                setConfirm(false);
            },
            onError: () => setConfirm(false),
        });
    return (
        <tr>
            <td>
                <strong>{u.name}</strong>
                <br />
                {u.email}
            </td>
            <td>{u.role}</td>
            <td>
                <Badge status={u.status} />
            </td>
            <td>
                <form
                    className="care-form"
                    style={{ minWidth: 240, gap: 9 }}
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (
                            form.data.status !== 'active' &&
                            form.data.status !== u.status
                        )
                            setConfirm(true);
                        else submit();
                    }}
                >
                    <Errors errors={form.errors} />
                    <Field label={`Status for ${u.name}`}>
                        <select
                            value={form.data.status}
                            onChange={(e) =>
                                form.setData('status', e.target.value)
                            }
                        >
                            <option value="active">Active</option>
                            <option value="suspended">Suspended</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </Field>
                    <Field label={`Reason for ${u.name}`}>
                        <input
                            required
                            minLength={10}
                            maxLength={500}
                            value={form.data.reason}
                            onChange={(e) =>
                                form.setData('reason', e.target.value)
                            }
                        />
                    </Field>
                    <SubmitButton
                        processing={form.processing}
                        disabled={form.processing || u.id === auth.user.id}
                        className="care-button secondary"
                    >
                        Update account
                    </SubmitButton>
                </form>
                <ConfirmAction
                    open={confirm}
                    onOpenChange={setConfirm}
                    title={`Change ${u.name} to ${form.data.status}?`}
                    description="This account will lose protected access, including through existing sessions. Review any ongoing care arrangements before making this change."
                    action="Confirm account change"
                    onConfirm={submit}
                    processing={form.processing}
                />
            </td>
        </tr>
    );
}
export default function Users({
    users,
    filters,
}: {
    users: Paginated<Account>;
    filters: Record<string, string>;
}) {
    const form = useForm({ q: filters.q ?? '', role: filters.role ?? '' });
    return (
        <>
            <Title
                title="User management"
                description="Manage account status. Administrator privileges are provisioned through the protected server console."
            />
            <form
                className="care-filters"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.get('/admin/users');
                }}
            >
                <Field label="Search name or email">
                    <input
                        value={form.data.q}
                        onChange={(e) => form.setData('q', e.target.value)}
                    />
                </Field>
                <Field label="Role">
                    <select
                        value={form.data.role}
                        onChange={(e) => form.setData('role', e.target.value)}
                    >
                        <option value="">All roles</option>
                        <option value="family">Family</option>
                        <option value="caregiver">Caregiver</option>
                        <option value="admin">Administrator</option>
                    </select>
                </Field>
                <div className="care-actions">
                    <button className="care-button">Filter accounts</button>
                </div>
            </form>
            <div className="care-table-wrap">
                <table className="care-table">
                    <caption>Registered accounts</caption>
                    <thead>
                        <tr>
                            <th scope="col">Account</th>
                            <th scope="col">Role</th>
                            <th scope="col">Current status</th>
                            <th scope="col">Status controls</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.data.map((u) => (
                            <AccountRow key={u.id} account={u} />
                        ))}
                    </tbody>
                </table>
            </div>
            <Pagination page={users} />
        </>
    );
}
