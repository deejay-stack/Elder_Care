import { Head, Link } from '@inertiajs/react';
import {
    HeartHandshake,
    ArrowRight,
    ShieldCheck,
    CalendarDays,
    ClipboardList,
    Users,
    CheckCheck,
    BadgeCheck,
    Clock3,
    GraduationCap,
    XCircle,
    UsersRound,
} from 'lucide-react';
import {
    cloneElement,
    isValidElement,
    useId,
    type ReactNode,
    type ReactElement,
    type InputHTMLAttributes,
} from 'react';
import { m, useReducedMotion } from 'motion/react';
import type { CaregiverCard, Paginated, Booking } from '@/types/care';
import { careTime, statusText } from '@/lib/care';

export function Brand() {
    return (
        <Link href="/" className="care-brand">
            <span className="care-brand-mark">
                <HeartHandshake aria-hidden="true" size={26} />
            </span>
            <span>
                Elder Care <strong>Direct</strong>
                <small>CARE THAT CONNECTS</small>
            </span>
        </Link>
    );
}
export function Title({
    title,
    description,
    action,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    const reducedMotion = useReducedMotion();
    return (
        <>
            <Head title={title} />
            <m.div
                key={title}
                className="care-page-head"
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.22 }}
            >
                <div>
                    <h1>{title}</h1>
                    {description && <p>{description}</p>}
                </div>
                {action}
            </m.div>
        </>
    );
}
export function Field({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: ReactNode;
}) {
    const generatedId = useId();
    const control = isValidElement(children)
        ? (children as ReactElement<InputHTMLAttributes<HTMLInputElement>>)
        : null;
    const id = control?.props.id ?? `care-field-${generatedId}`;
    const content =
        control && typeof control.type === 'string'
            ? cloneElement(control, {
                  id,
                  'aria-invalid': error ? true : undefined,
                  'aria-describedby':
                      [
                          control.props['aria-describedby'],
                          error ? `${id}-error` : null,
                      ]
                          .filter(Boolean)
                          .join(' ') || undefined,
              })
            : children;
    return (
        <label className="care-field" htmlFor={id}>
            <span>{label}</span>
            {content}
            {error && (
                <span className="care-error" role="alert" id={`${id}-error`}>
                    {error}
                </span>
            )}
        </label>
    );
}
export function Errors({
    errors,
}: {
    errors: Record<string, string | undefined>;
}) {
    const messages = [...new Set(Object.values(errors).filter(Boolean))];
    return messages.length ? (
        <div className="care-errors" role="alert">
            <strong>Please check your information.</strong>
            <ul>
                {messages.map((message) => (
                    <li key={message}>{message}</li>
                ))}
            </ul>
        </div>
    ) : null;
}
export function Badge({ status }: { status: string }) {
    const kind = ['approved', 'completed', 'active', 'scheduled'].includes(
        status,
    )
        ? 'success'
        : [
                'rejected',
                'declined',
                'cancelled',
                'suspended',
                'inactive',
            ].includes(status)
          ? 'danger'
          : 'neutral';
    return <span className={`care-badge ${kind}`}>{statusText(status)}</span>;
}
export function Empty({
    title,
    description,
    href,
    action,
}: {
    title: string;
    description: string;
    href?: string;
    action?: string;
}) {
    return (
        <div className="care-empty">
            <HeartHandshake aria-hidden="true" size={34} />
            <h2>{title}</h2>
            <p>{description}</p>
            {href && (
                <Link className="care-button" href={href}>
                    {action ?? 'Get started'}
                    <ArrowRight aria-hidden="true" size={17} />
                </Link>
            )}
        </div>
    );
}
export function Pagination({ page }: { page: Paginated<unknown> }) {
    if (page.links.length <= 3) return null;
    return (
        <nav className="care-pagination" aria-label="Pagination">
            {page.links.map((link, i) =>
                link.url ? (
                    <Link
                        key={i}
                        href={link.url}
                        aria-current={link.active ? 'page' : undefined}
                    >
                        {link.label.replace(/&laquo;|&raquo;/g, '').trim()}
                    </Link>
                ) : (
                    <span key={i} aria-disabled="true">
                        {link.label.replace(/&laquo;|&raquo;/g, '').trim()}
                    </span>
                ),
            )}
        </nav>
    );
}
export function StatCards({
    items,
}: {
    items: { label: string; value: number }[];
}) {
    return (
        <div className="care-stats">
            {items.map((item) => (
                <div className="care-card care-stat" key={item.label}>
                    <span className="care-stat-icon" aria-hidden="true">
                        {(() => {
                            const Icon = /upcoming|confirmed/i.test(item.label)
                                ? CalendarDays
                                : /pending verif/i.test(item.label)
                                  ? BadgeCheck
                                  : /pending/i.test(item.label)
                                    ? ClipboardList
                                    : /completed/i.test(item.label)
                                      ? CheckCheck
                                      : /cancelled/i.test(item.label)
                                        ? XCircle
                                        : /caregiver/i.test(item.label)
                                          ? UsersRound
                                          : Users;
                            return <Icon size={20} strokeWidth={1.8} />;
                        })()}
                    </span>
                    <span>{item.label}</span>
                    <strong>{item.value.toLocaleString()}</strong>
                </div>
            ))}
        </div>
    );
}
export function CaregiverTile({ caregiver: c }: { caregiver: CaregiverCard }) {
    return (
        <article className="care-card caregiver-tile">
            <div className="care-row">
                <div className="care-avatar">
                    {c.photo_url ? (
                        <img
                            src={c.photo_url}
                            alt={`Portrait of ${c.name}`}
                            loading="lazy"
                        />
                    ) : (
                        <span
                            className="care-avatar-fallback"
                            aria-hidden="true"
                        >
                            {c.name
                                .split(' ')
                                .slice(-2)
                                .map((part) => part[0])
                                .join('')}
                        </span>
                    )}
                </div>
                <div>
                    <span className="care-eyebrow">
                        {c.service_area}, Bohol
                    </span>
                    <h2>
                        <Link href={`/caregivers/${c.id}`}>{c.name}</Link>
                    </h2>
                    <span className="care-verified">
                        <ShieldCheck size={15} aria-hidden="true" />
                        {c.is_demo
                            ? 'Fictional demonstration profile'
                            : 'Credentials reviewed'}
                    </span>
                </div>
            </div>
            <p className="care-clamp">{c.biography}</p>
            <p>
                <strong>{c.years_experience} years</strong> of reported
                experience
            </p>
            {c.qualifications[0] && (
                <p className="care-card-credential">
                    <GraduationCap size={16} aria-hidden="true" />
                    {c.qualifications[0].title}
                </p>
            )}
            <div className="care-tags">
                {c.skills.slice(0, 3).map((skill) => (
                    <span key={skill.id}>{skill.name}</span>
                ))}
            </div>
            <div className="care-availability-summary">
                <Clock3 size={15} aria-hidden="true" />
                <span>
                    {c.availability.length
                        ? `${c.availability.length} days with listed hours`
                        : 'Availability not listed'}{' '}
                    · View schedule
                </span>
            </div>
            <Link
                className="care-button secondary full"
                href={`/caregivers/${c.id}`}
            >
                View profile <ArrowRight size={17} aria-hidden="true" />
            </Link>
        </article>
    );
}
export function BookingList({
    bookings,
    appointmentLinks = false,
}: {
    bookings: Booking[];
    appointmentLinks?: boolean;
}) {
    return (
        <div className="care-record-list">
            {bookings.map((booking) => (
                <article className="care-card care-booking" key={booking.id}>
                    <div>
                        <span className="care-eyebrow">
                            {careTime(booking.starts_at)}
                        </span>
                        <h2>
                            <Link
                                href={
                                    appointmentLinks && booking.appointment_id
                                        ? `/appointments/${booking.appointment_id}`
                                        : `/requests/${booking.id}`
                                }
                            >
                                {booking.service}
                            </Link>
                        </h2>
                        <p>
                            {booking.elderly_name} · {booking.caregiver_name}
                        </p>
                    </div>
                    <div className="care-stack">
                        <Badge status={booking.status} />
                        <Link
                            href={
                                appointmentLinks && booking.appointment_id
                                    ? `/appointments/${booking.appointment_id}`
                                    : `/requests/${booking.id}`
                            }
                        >
                            View details <span aria-hidden="true">→</span>
                        </Link>
                    </div>
                </article>
            ))}
        </div>
    );
}
