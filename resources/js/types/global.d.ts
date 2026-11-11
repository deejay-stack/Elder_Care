import type { Auth } from '@/types/auth';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            sidebarOpen: boolean;
            navigation: { label: string; href: string }[];
            unreadNotifications: number;
            unreadMessages: number;
            notificationPreview: {
                id: string;
                data: { title: string; url: string };
                read_at: string | null;
                created_at: string;
            }[];
            flash: { success: string | null; warning: string | null };
            [key: string]: unknown;
        };
    }
}
