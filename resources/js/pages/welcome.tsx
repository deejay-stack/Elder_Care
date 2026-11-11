import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarDays,
    Check,
    HeartHandshake,
    MessageCircle,
    Search,
    ShieldCheck,
    UsersRound,
    Utensils,
    Footprints,
    House,
    HandHeart,
    ClipboardList,
} from 'lucide-react';
import { CaregiverTile, Empty } from '@/components/care/ui';
import { Reveal } from '@/components/care/reveal';
import type { CaregiverCard, Option } from '@/types/care';

const serviceIcons = [
    UsersRound,
    Utensils,
    Footprints,
    House,
    HandHeart,
    ClipboardList,
];
export default function Welcome({
    services,
    caregivers,
}: {
    services: (Option & { description: string })[];
    caregivers: CaregiverCard[];
}) {
    return (
        <>
            <Head title="Compassionate care, closer to home" />
            <div className="care-landing">
                <section
                    className="redesign-hero care-container"
                    aria-labelledby="hero-heading"
                >
                    <div className="redesign-hero-copy">
                        <Reveal>
                            <span className="care-kicker">
                                <span className="care-dot" /> CARE THAT CONNECTS
                                · BOHOL, PHILIPPINES
                            </span>
                        </Reveal>
                        <Reveal delay={0.04}>
                            <h1 id="hero-heading">
                                Compassionate care.
                                <br />
                                <em>Closer to home.</em>
                            </h1>
                        </Reveal>
                        <Reveal delay={0.08}>
                            <p className="care-hero-description">
                                A helping hand for your loved ones. A clearer
                                way to arrange it. Find caregivers, plan
                                everyday support, and stay connected through
                                each step of care.
                            </p>
                        </Reveal>
                        <Reveal delay={0.12}>
                            <div className="care-actions">
                                <Link
                                    className="care-button"
                                    href="/caregivers"
                                >
                                    Find a caregiver{' '}
                                    <ArrowRight size={19} aria-hidden="true" />
                                </Link>
                                <Link
                                    className="care-button secondary"
                                    href="/how-it-works"
                                >
                                    Learn how it works
                                </Link>
                            </div>
                            <div className="care-hero-assurances">
                                <span>
                                    <Check size={16} aria-hidden="true" />{' '}
                                    Nonmedical support
                                </span>
                                <span>
                                    <Check size={16} aria-hidden="true" />{' '}
                                    Private care coordination
                                </span>
                            </div>
                        </Reveal>
                    </div>
                    <Reveal className="care-hero-visual" delay={0.1}>
                        <figure>
                            <img
                                src="/images/care-at-home.webp"
                                alt="Illustrative scene of an older Filipina and a caregiver sharing a conversation at home"
                                width="1200"
                                height="800"
                                fetchPriority="high"
                            />
                            <figcaption>
                                AI-generated illustrative scene. People pictured
                                are not platform caregivers.
                            </figcaption>
                        </figure>
                        <div className="care-photo-note">
                            <span className="care-symbol peach">
                                <HeartHandshake size={26} aria-hidden="true" />
                            </span>
                            <div>
                                <strong>
                                    A little support.
                                    <br />A meaningful connection.
                                </strong>
                                <span>Everyday care, with dignity.</span>
                            </div>
                        </div>
                    </Reveal>
                </section>

                <div className="care-principles">
                    <div className="care-container">
                        <span>
                            <ShieldCheck aria-hidden="true" /> Information you
                            can review
                        </span>
                        <span>
                            <CalendarDays aria-hidden="true" /> Schedules in one
                            place
                        </span>
                        <span>
                            <MessageCircle aria-hidden="true" /> Conversations
                            that stay connected
                        </span>
                    </div>
                </div>

                <section
                    className="care-container care-landing-section"
                    aria-labelledby="steps-heading"
                >
                    <Reveal>
                        <div className="care-section-heading">
                            <div>
                                <span className="care-eyebrow">
                                    A SIMPLER WAY FORWARD
                                </span>
                                <h2 id="steps-heading">
                                    Good care starts with a connection.
                                </h2>
                                <p>
                                    From finding support to following everyday
                                    updates, we help you bring it together.
                                </p>
                            </div>
                            <Link
                                href="/how-it-works"
                                className="care-inline-link"
                            >
                                See how it works{' '}
                                <ArrowRight size={18} aria-hidden="true" />
                            </Link>
                        </div>
                    </Reveal>
                    <div className="care-grid care-process-grid">
                        {[
                            {
                                n: '01',
                                Icon: Search,
                                title: 'Find the right fit',
                                text: 'Explore skills, experience, reviewed qualifications and available hours.',
                            },
                            {
                                n: '02',
                                Icon: CalendarDays,
                                title: 'Make a plan together',
                                text: 'Share your family’s needs and request a time. Your caregiver reviews and confirms.',
                            },
                            {
                                n: '03',
                                Icon: HeartHandshake,
                                title: 'Stay part of their care',
                                text: 'Keep in touch privately and follow factual updates from agreed care activities.',
                            },
                        ].map(({ n, Icon, title, text }) => (
                            <Reveal key={n}>
                                <article className="care-process-card">
                                    <div className="care-process-top">
                                        <span className="care-symbol">
                                            <Icon
                                                size={25}
                                                aria-hidden="true"
                                            />
                                        </span>
                                        <span className="care-process-number">
                                            {n}
                                        </span>
                                    </div>
                                    <h3>{title}</h3>
                                    <p>{text}</p>
                                </article>
                            </Reveal>
                        ))}
                    </div>
                </section>

                <section
                    className="care-services-section"
                    aria-labelledby="services-heading"
                >
                    <div className="care-container care-landing-section">
                        <Reveal>
                            <div className="care-section-heading">
                                <div>
                                    <span className="care-eyebrow">
                                        SUPPORT FOR EVERYDAY LIVING
                                    </span>
                                    <h2 id="services-heading">
                                        Thoughtful help. Familiar routines.
                                    </h2>
                                    <p>
                                        Explore the nonmedical assistance listed
                                        on the platform.
                                    </p>
                                </div>
                            </div>
                        </Reveal>
                        <div className="care-grid care-services-grid">
                            {services.map((service, i) => {
                                const Icon =
                                    serviceIcons[i % serviceIcons.length];
                                return (
                                    <Reveal key={service.id}>
                                        <article className="care-card care-service-card">
                                            <span
                                                className={`care-symbol ${i % 2 ? 'peach' : ''}`}
                                            >
                                                <Icon
                                                    size={24}
                                                    aria-hidden="true"
                                                />
                                            </span>
                                            <h3>{service.name}</h3>
                                            <p>{service.description}</p>
                                            <Link
                                                href={`/caregivers?service=${service.id}`}
                                                className="care-inline-link"
                                            >
                                                Explore support{' '}
                                                <ArrowRight
                                                    size={17}
                                                    aria-hidden="true"
                                                />
                                            </Link>
                                        </article>
                                    </Reveal>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section
                    className="care-container care-landing-section"
                    aria-labelledby="discovery-heading"
                >
                    <Reveal>
                        <div className="care-section-heading">
                            <div>
                                <span className="care-eyebrow">
                                    PEOPLE BEHIND THE CARE
                                </span>
                                <h2 id="discovery-heading">
                                    Find support that feels right.
                                </h2>
                                <p>
                                    Take time to review professional information
                                    and discuss what your family needs.
                                </p>
                            </div>
                            <Link
                                href="/caregivers"
                                className="care-inline-link"
                            >
                                Explore caregivers{' '}
                                <ArrowRight size={18} aria-hidden="true" />
                            </Link>
                        </div>
                        <form
                            className="care-discovery-search"
                            action="/caregivers"
                            method="get"
                        >
                            <label>
                                <Search size={20} aria-hidden="true" />
                                <span className="sr-only">Caregiver name</span>
                                <input
                                    name="q"
                                    placeholder="Search by caregiver name"
                                />
                            </label>
                            <label>
                                <span className="sr-only">
                                    Service area in Bohol
                                </span>
                                <input
                                    name="area"
                                    placeholder="Service area in Bohol"
                                />
                            </label>
                            <button className="care-button" type="submit">
                                Find care{' '}
                                <ArrowRight size={18} aria-hidden="true" />
                            </button>
                        </form>
                    </Reveal>
                    {caregivers.length ? (
                        <>
                            <p className="care-demo-notice">
                                Development preview: fictional profiles are
                                labelled. Listings do not guarantee availability
                                or suitability.
                            </p>
                            <div className="care-grid">
                                {caregivers.map((caregiver) => (
                                    <CaregiverTile
                                        key={caregiver.id}
                                        caregiver={caregiver}
                                    />
                                ))}
                            </div>
                        </>
                    ) : (
                        <Empty
                            title="Caregiver profiles will appear here."
                            description="Approved profiles become discoverable after administrative review."
                            href="/register"
                            action="Join as a caregiver"
                        />
                    )}
                </section>

                <section className="care-container care-landing-section">
                    <Reveal className="care-connection-panel">
                        <div>
                            <span className="care-eyebrow">
                                CLARITY, COMFORT & CONNECTION
                            </span>
                            <h2>
                                Care for them.
                                <br />A clearer picture for you.
                            </h2>
                            <p>
                                When care is shared, the details matter. Keep
                                the right people informed without losing track
                                of the everyday.
                            </p>
                            <Link href="/about" className="care-inline-link">
                                Get to know Elder Care Direct{' '}
                                <ArrowRight size={18} aria-hidden="true" />
                            </Link>
                        </div>
                        <div className="care-connection-list">
                            {[
                                {
                                    Icon: ShieldCheck,
                                    title: 'Understand who you’re choosing',
                                    text: 'Review professional details and the status of submitted qualifications.',
                                },
                                {
                                    Icon: CalendarDays,
                                    title: 'Know what’s coming next',
                                    text: 'Keep requests, confirmed appointments and changes organized.',
                                },
                                {
                                    Icon: MessageCircle,
                                    title: 'Keep everyone on the same page',
                                    text: 'Coordinate privately and review updates you are authorized to see.',
                                },
                            ].map(({ Icon, title, text }) => (
                                <div key={title}>
                                    <span className="care-symbol">
                                        <Icon size={23} aria-hidden="true" />
                                    </span>
                                    <div>
                                        <h3>{title}</h3>
                                        <p>{text}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Reveal>
                </section>

                <section
                    className="care-container care-landing-section care-faq-layout"
                    aria-labelledby="faq-heading"
                >
                    <Reveal>
                        <span className="care-eyebrow">HERE TO HELP</span>
                        <h2 id="faq-heading">
                            A few things you
                            <br />
                            might be wondering.
                        </h2>
                        <p>Clear answers for your next step.</p>
                        <Link href="/faq" className="care-inline-link">
                            All frequently asked questions{' '}
                            <ArrowRight size={18} aria-hidden="true" />
                        </Link>
                    </Reveal>
                    <div className="care-faq">
                        {[
                            [
                                'What kind of care can I arrange?',
                                'The platform supports nonmedical assistance such as companionship, daily routines and meal preparation. Discuss your needs and the caregiver’s qualifications before agreeing to a service.',
                            ],
                            [
                                'How is an appointment confirmed?',
                                'Send a care request with your preferred schedule. The caregiver reviews it and accepts or declines. An appointment is confirmed only after acceptance and scheduling checks.',
                            ],
                            [
                                'Can I follow care updates?',
                                'Authorized family accounts can review factual care activities recorded by the assigned caregiver. Private messages help you coordinate practical details.',
                            ],
                            [
                                'Does my elderly relative need an account?',
                                'No. Authorized family accounts manage private elderly profiles and arrange support on their behalf.',
                            ],
                        ].map(([question, answer]) => (
                            <details key={question}>
                                <summary>{question}</summary>
                                <p>{answer}</p>
                            </details>
                        ))}
                    </div>
                </section>

                <section className="care-container">
                    <Reveal className="care-final-cta">
                        <span className="care-eyebrow">
                            LET’S TAKE THE NEXT STEP
                        </span>
                        <h2>A little help can mean a lot.</h2>
                        <p>
                            Bring your family’s care into one thoughtful,
                            connected space.
                        </p>
                        <div className="care-actions">
                            <Link href="/register" className="care-button">
                                Create your family account{' '}
                                <ArrowRight size={18} aria-hidden="true" />
                            </Link>
                            <Link
                                href="/caregivers"
                                className="care-button secondary"
                            >
                                Explore caregivers
                            </Link>
                        </div>
                    </Reveal>
                </section>
            </div>
        </>
    );
}
