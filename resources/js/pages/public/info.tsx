import { Head, Link } from '@inertiajs/react';
const content: Record<
    string,
    { title: string; lead: string; sections: [string, string][] }
> = {
    about: {
        title: 'Care coordination, close to home.',
        lead: 'Elder Care Direct connects families and caregivers in Bohol, Philippines through one organized place to discover, request, schedule and coordinate nonmedical assistance.',
        sections: [
            [
                'Our purpose',
                'We help families review caregiver information and arrange everyday support. Caregivers can present their qualifications, manage availability and record care activities. Administrators review applications and oversee platform operations.',
            ],
            [
                'Respect and responsibility',
                'Families and caregivers remain responsible for the accuracy of information they provide and for confirming that an arrangement suits the elderly person’s needs. The platform supports coordination and does not replace professional care.',
            ],
        ],
    },
    'how-it-works': {
        title: 'A clear path to the right support.',
        lead: 'Start with your family’s needs. Keep the details organized as you arrange care.',
        sections: [
            [
                '1. Create your family account',
                'Register, verify your email and add an elderly family member’s profile. Confirm that you are authorized to share the information and record only what is needed for care coordination.',
            ],
            [
                '2. Find a caregiver',
                'Search by name, service area, skills, qualifications, experience or an available date and time. Review the profile, qualifications and available hours.',
            ],
            [
                '3. Request a service',
                'Select your family member, the kind of assistance and the preferred date and time. Your request remains pending until the caregiver responds.',
            ],
            [
                '4. Confirm and coordinate',
                'An accepted request creates an appointment. Use private messages for care coordination. Both participants can propose a new time; the other participant must approve it.',
            ],
            [
                '5. Follow care updates',
                'The assigned caregiver records factual care activities during the service. Authorized families can review the records and appointment history.',
            ],
            [
                'For caregivers',
                'Register as a caregiver, complete your professional profile, upload credentials privately and set your weekly availability. An administrator reviews your application before your profile becomes discoverable.',
            ],
        ],
    },
    faq: {
        title: 'Frequently asked questions',
        lead: 'Straightforward answers before you arrange care.',
        sections: [
            [
                'Where is the service area?',
                'Elder Care Direct is intended for families and caregivers in Bohol, Philippines. Check the service area in each caregiver’s profile.',
            ],
            [
                'What does reviewed mean?',
                'An administrator has reviewed submitted information through the platform. It is not a guarantee of service quality or an independent professional licensing authority. Confirm important qualifications and suitability directly. Fictional demonstration profiles are labeled.',
            ],
            [
                'Can an elderly person use a family account?',
                'An elderly person does not need a separate login. Authorized family accounts manage beneficiary profiles. Keep account credentials private and use the authorized family-access controls when sharing care records.',
            ],
            [
                'What happens when I change a schedule?',
                'The existing confirmed appointment is retained while the other participant reviews the proposed change. A new time is confirmed only after another conflict check.',
            ],
            [
                'Are messages an emergency service?',
                'No. Messages and notifications are for care coordination. Contact appropriate emergency services or responsible care personnel directly for urgent concerns.',
            ],
            [
                'Can I use the system offline?',
                'No. Saving records, sending messages and arranging appointments require a connection to the running platform. Refresh after an interrupted request and check the recorded status.',
            ],
            [
                'Does the platform prescribe medication?',
                'No. It does not diagnose, recommend treatments, prescribe medication or determine doses. Follow the instructions of the responsible qualified professional.',
            ],
        ],
    },
    contact: {
        title: 'Help and support',
        lead: 'For questions about a care arrangement, open its service request and message the relevant participant.',
        sections: [
            [
                'Account and platform concerns',
                'Use the platform operator’s contact below for account access, verification decisions or technical issues. Include the relevant record number and a clear description. Do not send passwords or unnecessary sensitive care information.',
            ],
            [
                'Urgent concerns',
                'Contact the responsible caregiver, family member or appropriate emergency service directly. This platform does not dispatch emergency services.',
            ],
        ],
    },
    privacy: {
        title: 'Privacy notice',
        lead: 'Elder Care Direct processes information to support authorized nonmedical care coordination. Notice version: November 2026. This local development instance is intended for fictional test records.',
        sections: [
            [
                'Who operates this instance',
                'The production platform operator and privacy contact must be identified before collecting real personal information. Use the configured operator contact below for access, correction, sharing and deletion requests.',
            ],
            [
                'Information and purpose',
                'Account details support authentication and communication. Caregiver professional information and credentials support discovery and administrative review. Elderly profiles, supplied care instructions, requests and factual activity records support agreed care services. Record only information necessary for that purpose and only when you have appropriate authority.',
            ],
            [
                'Who can see information',
                'Approved public caregiver profiles show selected professional information. Credential files are private to their owner and authorized reviewers. Elderly records are restricted to authorized families, caregivers with an active assignment and permitted administrators. Conversations are restricted to their participants; ordinary administrative communications oversight exposes metadata.',
            ],
            [
                'Sharing and choices',
                'A primary family account can grant or revoke another verified family account’s access. Share information about another person only with the necessary authority and permissions. Account and family-record acknowledgments record the notice version and time; they do not establish every legal basis required for all sensitive-data processing.',
            ],
            [
                'Protection and retention',
                'The application restricts access, encrypts sensitive record fields, protects private downloads and records important actions. Deactivating an account removes access while preserving records needed for accountability. The production operator must adopt a justified retention schedule and secure backup/deletion procedures. Existing messages and historical factual records remain available to their authorized participants within that policy.',
            ],
            [
                'Your requests',
                'Contact the operator to request access, correction, restriction, withdrawal where applicable or review of retention/deletion. Confirm identity through a private process. Public operation requires an operator-approved privacy impact assessment and review of applicable Philippine privacy obligations.',
            ],
        ],
    },
    terms: {
        title: 'Terms of use',
        lead: 'Use Elder Care Direct responsibly for nonmedical caregiver discovery and care coordination in Bohol.',
        sections: [
            [
                'Accounts and truthful information',
                'Provide accurate information, protect your account and access only records you are authorized to use. Caregivers must not misrepresent qualifications. Administrators may reject or suspend accounts and applications when necessary.',
            ],
            [
                'Arranging care',
                'A submitted request is not a confirmed appointment. Caregiver acceptance and successful scheduling checks create the appointment. Discuss practical requirements directly and review any proposed changes before approving them.',
            ],
            [
                'Scope and safety',
                'The platform does not provide medical diagnosis, treatment, emergency dispatch, surveillance or medication prescribing. It does not replace professional care, direct supervision or established emergency procedures.',
            ],
            [
                'Availability and records',
                'Online functions depend on connectivity and platform operation. Verify important arrangements and factual records with the responsible participants. Do not assume an external email or emergency message was delivered because an in-platform notification exists.',
            ],
            [
                'Privacy and respectful communication',
                'Share necessary information only with authorized people. Use private conversations respectfully for care coordination. Review the privacy notice and contact the operator about concerns. Public production terms require the identified operator’s final review.',
            ],
        ],
    },
};
export default function Info({
    page,
    supportEmail,
}: {
    page: string;
    supportEmail: string | null;
}) {
    const item = content[page];
    return (
        <div className="care-container">
            <article className="care-prose">
                <Head title={item.title} />
                <span className="care-eyebrow">ELDER CARE DIRECT</span>
                <h1>{item.title}</h1>
                <p>{item.lead}</p>
                {item.sections.map(([heading, text]) => (
                    <section key={heading}>
                        <h2>{heading}</h2>
                        <p>{text}</p>
                    </section>
                ))}
                {['contact', 'privacy'].includes(page) && (
                    <section>
                        <h2>Operator contact</h2>
                        {supportEmail ? (
                            <a href={`mailto:${supportEmail}`}>
                                {supportEmail}
                            </a>
                        ) : (
                            <p>
                                The operator has not configured a public support
                                contact for this development instance. Use
                                fictional data until the operator and privacy
                                contact are published.
                            </p>
                        )}
                    </section>
                )}
                {page === 'privacy' && (
                    <p>
                        References:{' '}
                        <a
                            href="https://privacy.gov.ph/data%20-privacy-act/"
                            target="_blank"
                            rel="noreferrer"
                        >
                            National Privacy Commission — Data Privacy Act
                        </a>{' '}
                        and{' '}
                        <a
                            href="https://privacy.gov.ph/implementing-rules-regulations-data-privacy-act-2012/"
                            target="_blank"
                            rel="noreferrer"
                        >
                            implementing rules and regulations
                        </a>
                        .
                    </p>
                )}
                <div className="care-actions">
                    <Link href="/caregivers" className="care-button">
                        Find a caregiver
                    </Link>
                    <Link href="/contact">Get support</Link>
                </div>
            </article>
        </div>
    );
}
