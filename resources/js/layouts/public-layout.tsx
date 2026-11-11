import { Link, usePage } from '@inertiajs/react';
import { Menu, HeartHandshake } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Brand } from '@/components/care/ui';
import {
    publicNavigation,
    activeNavigation,
} from '@/components/care/navigation';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { usePageLoading } from '@/hooks/use-page-loading';
import { LoadingContent } from '@/components/care/loading-content';
import { useNavigationFocus } from '@/hooks/use-navigation-focus';

export default function PublicLayout({ children }: { children: ReactNode }) {
    const { auth } = usePage().props;
    const { url } = usePage();
    const [open, setOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        const update = () => setScrolled(window.scrollY > 12);
        update();
        window.addEventListener('scroll', update, { passive: true });
        return () => window.removeEventListener('scroll', update);
    }, []);
    const navigating = useRef(false);
    const navigate = () => {
        navigating.current = open;
        setOpen(false);
    };
    const loading = usePageLoading();
    useNavigationFocus(Boolean(loading));
    const active = activeNavigation(url, publicNavigation);
    useEffect(() => {
        const media = matchMedia('(min-width: 1151px)');
        const close = () => {
            if (media.matches) setOpen(false);
        };
        media.addEventListener('change', close);
        return () => media.removeEventListener('change', close);
    }, []);
    const links = publicNavigation.map(({ href, label }) => (
        <Link
            key={href}
            href={href}
            aria-current={active === href ? 'page' : undefined}
            onClick={navigate}
        >
            <span>{label}</span>
        </Link>
    ));
    const account = auth.user ? (
        <Link className="care-button" href="/dashboard" onClick={navigate}>
            My dashboard
        </Link>
    ) : (
        <>
            <Link
                href="/login"
                className="care-login-action"
                onClick={navigate}
            >
                Log in
            </Link>
            <Link className="care-button" href="/register" onClick={navigate}>
                Get started
            </Link>
        </>
    );
    return (
        <div className="care-public">
            <a className="care-skip" href="#main-content">
                Skip to content
            </a>
            <header
                className={`care-public-header${scrolled ? ' is-scrolled' : ''}`}
            >
                <Brand />
                <nav
                    className="care-public-desktop"
                    aria-label="Main navigation"
                >
                    {links}
                    {account}
                </nav>
                <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger asChild>
                        <button
                            className="care-icon care-public-menu-button"
                            aria-label="Open main navigation"
                        >
                            <Menu aria-hidden="true" />
                        </button>
                    </SheetTrigger>
                    <SheetContent
                        side="right"
                        className="care-drawer care-public-drawer"
                        onCloseAutoFocus={(event) => {
                            if (navigating.current) event.preventDefault();
                            navigating.current = false;
                        }}
                    >
                        <SheetHeader>
                            <SheetTitle>Explore Elder Care Direct</SheetTitle>
                            <SheetDescription>
                                Find care and learn how the platform works.
                            </SheetDescription>
                        </SheetHeader>
                        <div className="care-drawer-body">
                            <nav aria-label="Main navigation">
                                {links}
                                <div className="care-drawer-account">
                                    {account}
                                </div>
                            </nav>
                            <p className="care-note">
                                <HeartHandshake size={20} aria-hidden="true" />
                                Care, trust and clarity for your family.
                            </p>
                        </div>
                    </SheetContent>
                </Sheet>
            </header>
            <main id="main-content" aria-busy={Boolean(loading)}>
                <div className="care-content-boundary">
                    <div
                        aria-hidden={Boolean(loading) || undefined}
                        inert={Boolean(loading)}
                        className={loading ? 'care-content-pending' : undefined}
                    >
                        {children}
                    </div>
                    <LoadingContent destination={loading} />
                </div>
            </main>
            <footer className="care-footer">
                <div className="care-footer-grid">
                    <div>
                        <Brand />
                        <p>
                            Bringing families and caregivers closer, with
                            thoughtful support for everyday life in Bohol.
                        </p>
                    </div>
                    <div>
                        <h2>Explore</h2>
                        <nav aria-label="Footer navigation">
                            <Link href="/about">About</Link>
                            <Link href="/how-it-works">How it works</Link>
                            <Link href="/caregivers">Find caregivers</Link>
                            <Link href="/faq">FAQs</Link>
                        </nav>
                    </div>
                    <div>
                        <h2>Get connected</h2>
                        <nav aria-label="Account links">
                            <Link href="/register">Create an account</Link>
                            <Link href="/login">Log in</Link>
                            <Link href="/contact">Contact & support</Link>
                        </nav>
                    </div>
                    <div>
                        <h2>Your peace of mind</h2>
                        <nav aria-label="Policy links">
                            <Link href="/privacy">Privacy notice</Link>
                            <Link href="/terms">Terms of use</Link>
                        </nav>
                    </div>
                </div>
                <p className="care-footer-note">
                    <span>Elder Care Direct · Care that connects.</span>
                    <span>
                        Nonmedical support. Contact appropriate emergency
                        services for urgent concerns.
                    </span>
                </p>
            </footer>
        </div>
    );
}
