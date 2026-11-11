import { Link } from '@inertiajs/react';
import { UserRound } from 'lucide-react';
import { Title } from '@/components/care/ui';
import { careTime, weekdays } from '@/lib/care';
import type { CaregiverCard } from '@/types/care';
export default function Profile({
    caregiver: c,
    unavailableDates,
    busy,
}: {
    caregiver: CaregiverCard;
    unavailableDates: string[];
    busy: { starts_at: string; ends_at: string }[];
}) {
    return (
        <>
            <Title
                title={c.name}
                description={`${c.service_area}, Bohol · ${c.years_experience} years of reported experience`}
                action={
                    <Link
                        className="care-button"
                        href={`/requests/create?caregiver=${c.id}`}
                    >
                        Request care →
                    </Link>
                }
            />
            {c.is_demo && (
                <div className="care-note">
                    Fictional demonstration profile. This is not an actual
                    verified professional or offer of care.
                </div>
            )}
            <div className="care-details">
                <div className="care-card">
                    <div className="care-row">
                        <div className="care-avatar large">
                            {c.photo_url ? (
                                <img
                                    src={c.photo_url}
                                    alt={`Portrait of ${c.name}`}
                                />
                            ) : (
                                <UserRound size={45} aria-hidden="true" />
                            )}
                        </div>
                        <div>
                            <h2>A little about me</h2>
                            <p>
                                {c.is_demo
                                    ? 'Synthetic development information'
                                    : 'Professional information supplied by the caregiver'}
                            </p>
                        </div>
                    </div>
                    <p style={{ whiteSpace: 'pre-wrap', marginTop: 23 }}>
                        {c.biography}
                    </p>
                    <h2 style={{ marginTop: 28 }}>Skills and assistance</h2>
                    <div className="care-tags">
                        {c.skills.map((s) => (
                            <span key={s.id}>{s.name}</span>
                        ))}
                    </div>
                    <ul>
                        {c.services.map((s) => (
                            <li key={s.id}>{s.name}</li>
                        ))}
                    </ul>
                    <h2 style={{ marginTop: 28 }}>Reviewed qualifications</h2>
                    {c.qualifications.length ? (
                        c.qualifications.map((q, i) => (
                            <p key={i}>
                                <strong>{q.title}</strong>
                                <br />
                                {q.issuer}
                            </p>
                        ))
                    ) : (
                        <p>
                            No individual qualification details are published.
                        </p>
                    )}
                    <p className="care-note">
                        Administrative review does not guarantee suitability or
                        service quality. Confirm important information before
                        agreeing to care.
                    </p>
                </div>
                <aside className="care-card">
                    <h2>Available hours</h2>
                    <p>All times are Philippine time.</p>
                    <dl style={{ marginTop: 18 }}>
                        {c.availability.map((a) => (
                            <div key={a.weekday}>
                                <dt>{weekdays[a.weekday]}</dt>
                                <dd>
                                    {a.starts_at.slice(0, 5)} –{' '}
                                    {a.ends_at.slice(0, 5)}
                                </dd>
                            </div>
                        ))}
                    </dl>
                    {unavailableDates.length > 0 && (
                        <>
                            <h2 style={{ marginTop: 25 }}>Unavailable dates</h2>
                            <p>{unavailableDates.join(', ')}</p>
                        </>
                    )}
                    {busy.length > 0 && (
                        <>
                            <h2 style={{ marginTop: 25 }}>Reserved times</h2>
                            {busy.map((b, i) => (
                                <p key={i}>
                                    {careTime(b.starts_at)}
                                    <br />
                                    until {careTime(b.ends_at)}
                                </p>
                            ))}
                        </>
                    )}
                    <div className="care-actions">
                        <Link
                            href={`/requests/create?caregiver=${c.id}`}
                            className="care-button full"
                        >
                            Request care
                        </Link>
                    </div>
                </aside>
            </div>
        </>
    );
}
