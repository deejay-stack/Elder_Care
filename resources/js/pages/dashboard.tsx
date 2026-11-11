import { Link, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    CalendarDays,
    ClipboardList,
    GraduationCap,
    HeartHandshake,
    HeartPulse,
    MessageCircle,
    UserPlus,
    CalendarClock,
} from 'lucide-react';
import {
    Title,
    StatCards,
    BookingList,
    Empty,
    Badge,
} from '@/components/care/ui';
import type { Appointment } from '@/types/care';
import { CareGuide } from '@/components/care/care-guide';
import {
    QuickActions,
    RecentUpdates,
} from '@/components/care/dashboard-panels';

export default function Dashboard({
    statistics,
    upcoming,
    caregiverStatus,
}: {
    statistics: { label: string; value: number }[];
    upcoming: Appointment[];
    caregiverStatus: string | null;
}) {
    const { auth } = usePage().props;
    const caregiver = auth.user.role === 'caregiver';
    return (
        <>
            <Title
                title={`Welcome, ${auth.user.name.split(' ')[0]}.`}
                description={
                    caregiver
                        ? 'Your care workspace, thoughtfully organized.'
                        : 'A little more clarity for the care that matters.'
                }
                action={
                    <Link
                        className="care-button"
                        href={caregiver ? '/caregiver/profile' : '/caregivers'}
                    >
                        {caregiver ? 'Manage my profile' : 'Find a caregiver'}{' '}
                        <ArrowUpRight size={18} aria-hidden="true" />
                    </Link>
                }
            />
            <section className="care-dashboard-banner">
                <div>
                    <span className="care-eyebrow">
                        {caregiver
                            ? 'MEANINGFUL WORK. THOUGHTFULLY PLANNED.'
                            : 'YOUR FAMILY, AT THE HEART OF IT.'}
                    </span>
                    <h2>
                        {caregiver
                            ? 'Make room for a good day of care.'
                            : 'Small plans. More connected care.'}
                    </h2>
                    <p>
                        {caregiver
                            ? 'Keep your availability up to date, review incoming requests and stay connected with the families you support.'
                            : 'Bring the schedules, conversations and everyday details together, so you can focus on the people behind them.'}
                    </p>
                </div>
                <span className="care-symbol">
                    <HeartHandshake
                        size={35}
                        strokeWidth={1.4}
                        aria-hidden="true"
                    />
                </span>
            </section>
            {caregiverStatus && (
                <div className="care-note">
                    Professional profile: <Badge status={caregiverStatus} />
                    {caregiverStatus !== 'approved' && (
                        <p>
                            Complete your profile, qualifications and
                            availability for administrative review.
                        </p>
                    )}
                </div>
            )}
            <StatCards items={statistics} />
            <div className="care-dashboard-grid">
                <div>
                    <section className="care-dashboard-panel">
                        <div className="care-section-bar">
                            <h2>Your upcoming care</h2>
                            <Link href="/appointments">
                                All appointments{' '}
                                <ArrowUpRight size={15} aria-hidden="true" />
                            </Link>
                        </div>
                        {upcoming.length ? (
                            <BookingList bookings={upcoming} appointmentLinks />
                        ) : (
                            <Empty
                                title="A little planning, a clearer day."
                                description={
                                    caregiver
                                        ? 'Accepted requests will appear here as confirmed appointments.'
                                        : 'Your confirmed appointments will appear here. Start with an elderly profile and find suitable support.'
                                }
                                href={
                                    caregiver ? '/requests' : '/elderly/create'
                                }
                                action={
                                    caregiver
                                        ? 'Review service requests'
                                        : 'Add an elderly profile'
                                }
                            />
                        )}
                    </section>
                    <div className="care-dashboard-links">
                        <article className="care-card">
                            <span className="care-symbol">
                                <MessageCircle size={23} aria-hidden="true" />
                            </span>
                            <h2>Keep the conversation going.</h2>
                            <p>
                                Share practical details with the family or
                                caregiver involved in your care arrangement.
                            </p>
                            <Link href="/messages" className="care-inline-link">
                                Open messages{' '}
                                <ArrowUpRight size={16} aria-hidden="true" />
                            </Link>
                        </article>
                        <article className="care-card">
                            <span className="care-symbol peach">
                                <HeartPulse size={23} aria-hidden="true" />
                            </span>
                            <h2>Everyday updates matter.</h2>
                            <p>
                                {caregiver
                                    ? 'Record factual care activities for your assigned services.'
                                    : 'Follow recorded activities and the progress of agreed care tasks.'}
                            </p>
                            <Link
                                href="/activities"
                                className="care-inline-link"
                            >
                                View care activities{' '}
                                <ArrowUpRight size={16} aria-hidden="true" />
                            </Link>
                        </article>
                    </div>
                </div>
                <aside className="care-dashboard-aside">
                    <QuickActions
                        items={
                            caregiver
                                ? [
                                      {
                                          label: 'Update my availability',
                                          href: '/caregiver/availability',
                                          icon: CalendarClock,
                                      },
                                      {
                                          label: 'Review service requests',
                                          href: '/requests',
                                          icon: ClipboardList,
                                      },
                                      {
                                          label: 'Manage qualifications',
                                          href: '/caregiver/profile#qualifications',
                                          icon: GraduationCap,
                                      },
                                  ]
                                : [
                                      {
                                          label: 'Add an elderly profile',
                                          href: '/elderly/create',
                                          icon: UserPlus,
                                      },
                                      {
                                          label: 'Review service requests',
                                          href: '/requests',
                                          icon: ClipboardList,
                                      },
                                      {
                                          label: 'Check my appointments',
                                          href: '/appointments',
                                          icon: CalendarDays,
                                      },
                                  ]
                        }
                    />
                    <RecentUpdates />
                </aside>
            </div>
            <CareGuide>
                <p>
                    {caregiver
                        ? 'Accept a request only when the support and schedule are suitable. Start the appointment at the confirmed time to record factual activities. Keep qualifications and availability current.'
                        : 'A request becomes a confirmed appointment only after caregiver acceptance and scheduling checks. Use private messages to agree on practical details, and access only records you are authorized to manage.'}
                </p>
                <Link href="/how-it-works">
                    Review how care coordination works
                </Link>
            </CareGuide>
        </>
    );
}
