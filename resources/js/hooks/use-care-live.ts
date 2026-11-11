import { router } from '@inertiajs/react';
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { useEffect, useState } from 'react';
import { useNetworkStatus } from '@/hooks/use-network-status';

declare global {
    interface Window {
        Pusher: typeof Pusher;
    }
}
let client: Echo<'reverb'> | null = null;
let pending: ReturnType<typeof setTimeout> | undefined;
let busy = false;
let watchingRouter = false;

function refresh() {
    clearTimeout(pending);
    pending = setTimeout(() => {
        if (!navigator.onLine || document.visibilityState !== 'visible') return;
        if (busy) {
            refresh();
            return;
        }
        router.reload();
    }, 400);
}

function connection() {
    if (!import.meta.env.VITE_REVERB_APP_KEY || typeof window === 'undefined')
        return null;
    if (!watchingRouter) {
        router.on('start', () => {
            busy = true;
        });
        router.on('finish', () => {
            busy = false;
        });
        watchingRouter = true;
    }
    if (!client) {
        window.Pusher = Pusher;
        const cookie = document.cookie
            .split('; ')
            .find((item) => item.startsWith('XSRF-TOKEN='));
        client = new Echo({
            broadcaster: 'reverb',
            key: import.meta.env.VITE_REVERB_APP_KEY,
            wsHost: import.meta.env.VITE_REVERB_HOST,
            wsPort: Number(import.meta.env.VITE_REVERB_PORT || 8080),
            wssPort: Number(import.meta.env.VITE_REVERB_PORT || 443),
            forceTLS: import.meta.env.VITE_REVERB_SCHEME === 'https',
            enabledTransports: ['ws', 'wss'],
            authEndpoint: '/broadcasting/auth',
            auth: {
                headers: {
                    'X-XSRF-TOKEN': cookie
                        ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length))
                        : '',
                    Accept: 'application/json',
                },
            },
        });
    }
    return client;
}

export function disconnectCareLive() {
    client?.disconnect();
    client = null;
    clearTimeout(pending);
}

export function useCareLive(name: string | null, poll = false) {
    const [connected, setConnected] = useState(false);
    const online = useNetworkStatus();
    useEffect(() => {
        if (!name) return;
        const echo = connection();
        const channel = echo?.private(name);
        channel
            ?.listen('.care.updated', refresh)
            .subscribed(() => setConnected(true))
            .error(() => setConnected(false));
        const stateChanged = ({ current }: { current: string }) => {
            if (current !== 'connected') setConnected(false);
        };
        echo?.connector.pusher.connection.bind('state_change', stateChanged);
        const timer = poll ? setInterval(refresh, 15_000) : undefined;
        const resumed = () => {
            if (document.visibilityState === 'visible') refresh();
        };
        if (poll) window.addEventListener('online', refresh);
        if (poll) document.addEventListener('visibilitychange', resumed);
        return () => {
            if (timer) clearInterval(timer);
            if (poll) window.removeEventListener('online', refresh);
            if (poll) document.removeEventListener('visibilitychange', resumed);
            echo?.connector.pusher.connection.unbind(
                'state_change',
                stateChanged,
            );
            echo?.leave(name);
        };
    }, [name, poll]);
    return connected && online;
}
