import { Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    BadgeCheck,
    CalendarRange,
    ChartColumn,
    ShieldCheck,
    Users,
} from 'lucide-react';
import { Title, StatCards } from '@/components/care/ui';
import { CareGuide } from '@/components/care/care-guide';
import {
    QuickActions,
    RecentUpdates,
} from '@/components/care/dashboard-panels';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

export default function AdminDashboard({
    statistics,
}: {
    statistics: { label: string; value: number }[];
}) {
    const statuses = statistics.filter((item) =>
        [
            'Confirmed appointments',
            'Completed services',
            'Cancelled appointments',
        ].includes(item.label),
    );
    const total = statuses.reduce((sum, item) => sum + item.value, 0);
    return (
        <>
            <Title
                title="Platform overview"
                description="The people, care arrangements and updates that need your attention."
                action={
                    <Link
                        href="/admin/reports"
                        className="care-button secondary"
                    >
                        View reports{' '}
                        <ArrowUpRight size={18} aria-hidden="true" />
                    </Link>
                }
            />
            <section className="care-dashboard-banner">
                <div>
                    <span className="care-eyebrow">
                        YOUR ADMINISTRATION WORKSPACE
                    </span>
                    <h2>Thoughtful oversight. Better coordination.</h2>
                    <p>
                        Review applications, keep care arrangements organized
                        and support responsible access to the platform.
                    </p>
                </div>
                <span className="care-symbol">
                    <ShieldCheck
                        size={35}
                        strokeWidth={1.5}
                        aria-hidden="true"
                    />
                </span>
            </section>
            <StatCards items={statistics} />
            <div className="care-dashboard-grid">
                <div>
                    <section className="care-dashboard-panel">
                        <div className="care-section-bar">
                            <h2>Care arrangements at a glance</h2>
                            <Link href="/appointments">
                                View appointments{' '}
                                <ArrowUpRight size={15} aria-hidden="true" />
                            </Link>
                        </div>
                        <p className="care-note">
                            Scheduled, completed and cancelled appointment
                            records from the database.
                        </p>
                        <div className="care-admin-workload">
                            {statuses.map((item) => (
                                <div key={item.label}>
                                    <label
                                        htmlFor={`summary-${item.label.replaceAll(' ', '-')}`}
                                    >
                                        <span>{item.label}</span>
                                        <strong>
                                            {item.value.toLocaleString()}
                                        </strong>
                                    </label>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <meter
                                                id={`summary-${item.label.replaceAll(' ', '-')}`}
                                                min={0}
                                                max={Math.max(1, total)}
                                                value={item.value}
                                                tabIndex={0}
                                            />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            {item.value} of {total} records in
                                            these three statuses
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                            ))}
                        </div>
                        <Link
                            href="/admin/reports"
                            className="care-inline-link"
                        >
                            Filter and explore records{' '}
                            <ArrowUpRight size={16} aria-hidden="true" />
                        </Link>
                    </section>
                    <div className="care-dashboard-links">
                        {[
                            {
                                Icon: BadgeCheck,
                                title: 'People behind the care.',
                                text: 'Review professional information and private credentials before approving an application.',
                                href: '/admin/caregivers?status=pending',
                                action: 'Review applications',
                            },
                            {
                                Icon: ChartColumn,
                                title: 'Details you can account for.',
                                text: 'Review actual service records by date, print summaries or export necessary information.',
                                href: '/admin/reports',
                                action: 'Explore reports',
                            },
                        ].map(({ Icon, title, text, href, action }) => (
                            <article key={href} className="care-card">
                                <span className="care-symbol">
                                    <Icon size={23} aria-hidden="true" />
                                </span>
                                <h2>{title}</h2>
                                <p>{text}</p>
                                <Link href={href} className="care-inline-link">
                                    {action}{' '}
                                    <ArrowUpRight
                                        size={16}
                                        aria-hidden="true"
                                    />
                                </Link>
                            </article>
                        ))}
                    </div>
                </div>
                <aside className="care-dashboard-aside">
                    <QuickActions
                        items={[
                            {
                                label: 'Review verification requests',
                                href: '/admin/caregivers?status=pending',
                                icon: BadgeCheck,
                            },
                            {
                                label: 'Manage user accounts',
                                href: '/admin/users',
                                icon: Users,
                            },
                            {
                                label: 'Review appointments',
                                href: '/appointments',
                                icon: CalendarRange,
                            },
                        ]}
                    />
                    <RecentUpdates />
                </aside>
            </div>
            <CareGuide>
                <p>
                    Verify submitted information before approving professional
                    profiles. Resolve ongoing arrangements when restricting
                    access. Reports use actual records and the selected
                    Philippine date range.
                </p>
                <Link href="/admin/audit">Review activity history</Link>
            </CareGuide>
        </>
    );
}
