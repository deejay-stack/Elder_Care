import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Bell, type LucideIcon } from 'lucide-react';
import { careTime } from '@/lib/care';

export function QuickActions({
    items,
}: {
    items: { label: string; href: string; icon: LucideIcon }[];
}) {
    return (
        <section className="care-dashboard-panel">
            <span className="care-eyebrow">A HELPFUL SHORTCUT</span>
            <h2>What would you like to do?</h2>
            <div className="care-quick-actions">
                {items.map(({ label, href, icon: Icon }) => (
                    <Link key={href} href={href}>
                        <span className="care-symbol">
                            <Icon size={19} aria-hidden="true" />
                        </span>
                        <span>{label}</span>
                        <ArrowUpRight size={16} aria-hidden="true" />
                    </Link>
                ))}
            </div>
        </section>
    );
}
export function RecentUpdates() {
    const { notificationPreview, unreadNotifications } = usePage().props;
    return (
        <section className="care-dashboard-panel">
            <div className="care-section-bar">
                <h2>Your latest updates</h2>
                <Bell size={19} aria-hidden="true" />
            </div>
            <p className="care-note">
                {unreadNotifications} unread notification
                {unreadNotifications === 1 ? '' : 's'}
            </p>
            <div className="care-update-list">
                {notificationPreview?.length ? (
                    notificationPreview.slice(0, 3).map((item) => (
                        <Link href={item.data.url} key={item.id}>
                            <strong>{item.data.title}</strong>
                            <small>
                                {careTime(item.created_at)}
                                {!item.read_at && ' · Unread'}
                            </small>
                        </Link>
                    ))
                ) : (
                    <p className="care-note">
                        You’re all caught up. Relevant care updates will appear
                        here.
                    </p>
                )}
            </div>
            <Link className="care-inline-link" href="/notifications">
                View notification center{' '}
                <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
        </section>
    );
}
