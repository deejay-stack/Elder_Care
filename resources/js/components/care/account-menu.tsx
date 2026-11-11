import { Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    ChevronDown,
    LogOut,
    Settings,
    ShieldCheck,
    UserRound,
    Palette,
    ArrowRight,
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { careTime } from '@/lib/care';

export function AccountMenu() {
    const { auth } = usePage().props;
    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <button
                    className="care-account-trigger"
                    aria-label={`Account menu for ${auth.user.name}`}
                >
                    <span className="care-account-avatar" aria-hidden="true">
                        {auth.user.name.slice(0, 1)}
                    </span>
                    <span className="care-account-name">{auth.user.name}</span>
                    <ChevronDown size={16} aria-hidden="true" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="care-dropdown">
                <DropdownMenuLabel>
                    <span>{auth.user.name}</span>
                    <small>
                        {auth.user.role === 'admin'
                            ? 'Administrator'
                            : auth.user.role === 'caregiver'
                              ? 'Caregiver account'
                              : 'Family account'}
                    </small>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/settings/profile">
                        <UserRound />
                        My account
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/settings/security">
                        <ShieldCheck />
                        Password & security
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/settings/appearance">
                        <Palette />
                        Appearance
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.post('/logout')}>
                    <LogOut />
                    Log out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function NotificationMenu() {
    const { unreadNotifications, notificationPreview } = usePage().props;
    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <button
                    className="care-icon care-notification-trigger"
                    aria-label={`Notifications, ${unreadNotifications} unread`}
                >
                    <Bell size={21} aria-hidden="true" />
                    {unreadNotifications > 0 && (
                        <span className="care-count">
                            {unreadNotifications}
                        </span>
                    )}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="care-dropdown care-notification-menu"
            >
                <DropdownMenuLabel>
                    <strong>Notifications</strong>
                    <small>{unreadNotifications} unread updates</small>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notificationPreview?.length ? (
                    notificationPreview.map((item) => (
                        <DropdownMenuItem key={item.id} asChild>
                            <Link
                                href={item.data.url}
                                className="care-notification-preview"
                            >
                                <Bell size={18} aria-hidden="true" />
                                <span>
                                    <strong>{item.data.title}</strong>
                                    <small>
                                        {careTime(item.created_at)}
                                        {!item.read_at && ' · Unread'}
                                    </small>
                                </span>
                            </Link>
                        </DropdownMenuItem>
                    ))
                ) : (
                    <p className="care-menu-empty">
                        You’re all caught up. Care updates will appear here.
                    </p>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/notifications">
                        <Settings size={17} aria-hidden="true" />
                        View all notifications
                        <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
