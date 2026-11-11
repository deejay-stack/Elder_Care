import { Brand } from '@/components/care/ui';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="care-auth-shell">
            <aside
                className="care-auth-story"
                aria-label="About Elder Care Direct"
            >
                <Brand />
                <div>
                    <span className="care-eyebrow">CARE THAT FEELS CLOSER</span>
                    <h2>
                        For their everyday.
                        <br />
                        For your peace of mind.
                    </h2>
                    <p>
                        A thoughtful space to find support, make care
                        arrangements and stay connected with the people who
                        matter.
                    </p>
                    <img
                        src="/images/care-at-home.webp"
                        alt="Illustrative conversation between an older adult and a caregiver"
                        width="1200"
                        height="800"
                    />
                    <small>
                        AI-generated illustrative scene; people pictured are not
                        platform caregivers.
                    </small>
                </div>
                <p>Nonmedical care coordination in Bohol, Philippines.</p>
            </aside>
            <main className="care-auth-content">
                <div className="care-auth-mobile-brand">
                    <Brand />
                </div>
                <div className="care-auth-form">
                    <div className="care-auth-heading">
                        <span className="care-eyebrow">
                            WELCOME TO ELDER CARE DIRECT
                        </span>
                        <h1>{title}</h1>
                        <p>{description}</p>
                    </div>
                    {children}
                </div>
            </main>
        </div>
    );
}
