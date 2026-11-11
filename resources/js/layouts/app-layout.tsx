import { Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    HeartHandshake,
    Menu,
    LifeBuoy,
    PanelLeftClose,
    PanelLeftOpen,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { useCareLive, disconnectCareLive } from '@/hooks/use-care-live';
import { Brand } from '@/components/care/ui';
import { WorkspaceNavigation, LogoutLink } from '@/components/care/navigation';
import { AccountMenu, NotificationMenu } from '@/components/care/account-menu';
import { LoadingContent } from '@/components/care/loading-content';
import { usePageLoading } from '@/hooks/use-page-loading';
import PublicLayout from '@/layouts/public-layout';
import type { BreadcrumbItem } from '@/types';
import { useNetworkStatus } from '@/hooks/use-network-status';
import { useNavigationFocus } from '@/hooks/use-navigation-focus';

export default function AppLayout({
    children,
}: {
    children: React.ReactNode;
    breadcrumbs?: BreadcrumbItem[];
}) {
    const { auth, flash } = usePage().props;
    const [open, setOpen] = useState(false);
    const [compact, setCompact] = useState(false);
    const navigating = useRef(false);
    const online = useNetworkStatus();
    const loading = usePageLoading();
    useNavigationFocus(Boolean(loading));
    useCareLive(auth.user ? `account.${auth.user.id}` : null, true);
    useEffect(() => () => disconnectCareLive(), [auth.user?.id]);
    useEffect(() => {
        const media = matchMedia('(min-width: 951px)');
        const close = () => {
            if (media.matches) setOpen(false);
        };
        media.addEventListener('change', close);
        return () => media.removeEventListener('change', close);
    }, []);
    if (!auth.user)
        return (
            <PublicLayout>
                <div className="care-container care-content">{children}</div>
            </PublicLayout>
        );
    const caption =
        auth.user.role === 'admin'
            ? 'ADMINISTRATION'
            : auth.user.role === 'caregiver'
              ? 'YOUR CARE WORKSPACE'
              : 'YOUR FAMILY WORKSPACE';
    const sidebar = (
        <>
            <p className="care-nav-caption">{caption}</p>
            <WorkspaceNavigation
                onNavigate={() => {
                    navigating.current = open;
                    setOpen(false);
                }}
            />
            <div className="care-sidebar-bottom">
                <HeartHandshake size={22} aria-hidden="true" />
                <p>
                    Here for the people
                    <br />
                    who matter to you.
                </p>
                <Link href="/contact">
                    <LifeBuoy size={17} aria-hidden="true" />
                    <span>Help & support</span>
                </Link>
                <LogoutLink />
            </div>
        </>
    );
    return (
        <div className={`care-shell${compact ? ' is-compact' : ''}`}>
            <a className="care-skip" href="#main-content">
                Skip to content
            </a>
            <aside id="care-sidebar" className="care-sidebar desktop-only">
                <div className="care-sidebar-brand">
                    <Brand />
                </div>
                {sidebar}
                <button
                    className="care-sidebar-collapse"
                    aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
                    aria-expanded={!compact}
                    aria-controls="care-sidebar"
                    onClick={() => setCompact(!compact)}
                    title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    {compact ? (
                        <PanelLeftOpen size={20} aria-hidden="true" />
                    ) : (
                        <PanelLeftClose size={20} aria-hidden="true" />
                    )}
                    <span>Collapse navigation</span>
                </button>
            </aside>
            <div className="care-workspace">
                <header className="care-topbar">
                    <Sheet open={open} onOpenChange={setOpen}>
                        <SheetTrigger asChild>
                            <button
                                className="care-icon mobile-only"
                                aria-label="Open navigation"
                            >
                                <Menu aria-hidden="true" />
                            </button>
                        </SheetTrigger>
                        <SheetContent
                            side="left"
                            className="care-drawer"
                            onCloseAutoFocus={(event) => {
                                if (navigating.current) event.preventDefault();
                                navigating.current = false;
                            }}
                            onOpenAutoFocus={(event) => {
                                event.preventDefault();
                                document
                                    .querySelector<HTMLAnchorElement>(
                                        '[data-slot="sheet-content"] nav a',
                                    )
                                    ?.focus();
                            }}
                        >
                            <SheetHeader>
                                <SheetTitle>Workspace navigation</SheetTitle>
                                <SheetDescription>
                                    Choose a page in your care workspace.
                                </SheetDescription>
                            </SheetHeader>
                            <div className="care-drawer-body">{sidebar}</div>
                        </SheetContent>
                    </Sheet>
                    <span className="care-topbar-context">
                        Bohol, Philippines <span>· Philippine time</span>
                    </span>
                    <div className="care-row">
                        <NotificationMenu />
                        <AccountMenu />
                    </div>
                </header>
                <main
                    id="main-content"
                    className="care-main"
                    aria-busy={Boolean(loading)}
                    onSubmitCapture={(event) => {
                        if (!online) {
                            event.preventDefault();
                            event.stopPropagation();
                        }
                    }}
                >
                    {!online && (
                        <div className="care-errors" role="alert">
                            <AlertTriangle size={20} aria-hidden="true" />
                            <span>
                                You are offline. Reconnect before saving changes
                                or sending messages. Previously saved records
                                remain protected.
                            </span>
                        </div>
                    )}
                    {flash.success && (
                        <div
                            className="care-feedback"
                            role="status"
                            aria-atomic="true"
                        >
                            <CheckCircle2 size={21} aria-hidden="true" />
                            <span>{flash.success}</span>
                        </div>
                    )}
                    {flash.warning && (
                        <div className="care-errors" role="alert">
                            <AlertTriangle size={20} aria-hidden="true" />
                            <span>{flash.warning}</span>
                        </div>
                    )}
                    <div className="care-content-boundary">
                        <div
                            aria-hidden={Boolean(loading) || undefined}
                            inert={Boolean(loading)}
                            className={
                                loading ? 'care-content-pending' : undefined
                            }
                        >
                            {children}
                        </div>
                        <LoadingContent destination={loading} />
                    </div>
                </main>
                <footer className="care-workspace-footer">
                    Care coordination with clarity and respect.
                    <Link href="/privacy">Privacy notice</Link>
                </footer>
            </div>
        </div>
    );
}
