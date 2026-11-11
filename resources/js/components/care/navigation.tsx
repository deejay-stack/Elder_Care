import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    BadgeCheck,
    Bell,
    CalendarClock,
    CalendarDays,
    CalendarRange,
    ChartColumn,
    ClipboardCheck,
    ClipboardList,
    ContactRound,
    GraduationCap,
    HeartHandshake,
    HeartPulse,
    History,
    House,
    Info,
    LayoutDashboard,
    ListChecks,
    LogIn,
    LogOut,
    Mail,
    MessageCircle,
    MessageSquare,
    Search,
    Settings,
    UserPlus,
    UserRound,
    UserRoundCheck,
    Users,
    UsersRound,
    ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const icons: Record<string, LucideIcon> = {
    Overview: LayoutDashboard,
    'Find caregivers': Search,
    'Elderly profiles': Users,
    'Service requests': ClipboardList,
    Appointments: CalendarDays,
    'Care activities': HeartHandshake,
    Messages: MessageCircle,
    Notifications: Bell,
    'Account settings': Settings,
    'My profile': UserRound,
    Qualifications: GraduationCap,
    Availability: CalendarClock,
    'Assigned elderly clients': UsersRound,
    'User management': Users,
    'Caregiver management': UserRoundCheck,
    'Verification requests': BadgeCheck,
    'Elderly client records': ContactRound,
    'Care monitoring': Activity,
    'Communications metadata': ShieldCheck,
    Reports: ChartColumn,
    'Activity logs': History,
    'System settings': Settings,
};
export const publicNavigation = [
    { href: '/', label: 'Home', icon: House },
    { href: '/caregivers', label: 'Find caregivers', icon: Search },
    { href: '/how-it-works', label: 'How it works', icon: ListChecks },
    { href: '/about', label: 'About us', icon: Info },
    { href: '/contact', label: 'Contact', icon: Mail },
];
export const authNavigationIcons = {
    login: LogIn,
    register: UserPlus,
    dashboard: LayoutDashboard,
};

export function activeNavigation(url: string, items: { href: string }[]) {
    const current = new URL(url, 'http://eldercare.local');
    return items
        .filter(({ href }) => {
            const target = new URL(href, current.origin);
            if (target.hash && target.hash !== current.hash) return false;
            if (target.search && target.search !== current.search) return false;
            if (target.pathname === '/settings/profile')
                return current.pathname.startsWith('/settings/');
            return (
                current.pathname === target.pathname ||
                (!['/', '/dashboard', '/admin'].includes(target.pathname) &&
                    current.pathname.startsWith(target.pathname + '/'))
            );
        })
        .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

export function WorkspaceNavigation({
    onNavigate,
}: {
    onNavigate?: () => void;
}) {
    const { navigation, auth, unreadMessages, unreadNotifications } =
        usePage().props;
    const { url } = usePage();
    const active = activeNavigation(url, navigation);
    return (
        <nav aria-label="Workspace navigation">
            {navigation.map((item) => {
                let Icon = icons[item.label] ?? Settings;
                if (auth.user.role === 'caregiver') {
                    if (item.label === 'Messages') Icon = MessageSquare;
                    if (item.label === 'Care activities') Icon = HeartPulse;
                    if (item.label === 'Service requests')
                        Icon = ClipboardCheck;
                }
                if (auth.user.role === 'admin' && item.label === 'Appointments')
                    Icon = CalendarRange;
                const count =
                    item.href === '/messages'
                        ? unreadMessages
                        : item.href === '/notifications'
                          ? unreadNotifications
                          : 0;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        title={item.label}
                        aria-current={active === item.href ? 'page' : undefined}
                        onClick={onNavigate}
                    >
                        <Icon size={20} aria-hidden="true" strokeWidth={1.8} />
                        <span className="care-nav-label">{item.label}</span>
                        {count > 0 && (
                            <span
                                className="care-count"
                                aria-label={`${count} unread`}
                            >
                                {count}
                            </span>
                        )}
                    </Link>
                );
            })}
        </nav>
    );
}

export function LogoutLink() {
    return (
        <Link as="button" method="post" href="/logout" className="care-logout">
            <LogOut size={19} aria-hidden="true" />
            <span>Log out</span>
        </Link>
    );
}
