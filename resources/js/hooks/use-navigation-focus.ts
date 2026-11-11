import { usePage } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

export function useNavigationFocus(loading: boolean) {
    const { url } = usePage();
    const current = new URL(url, 'http://eldercare.local');
    const key = current.pathname + current.hash;
    const previous = useRef(key);
    useEffect(() => {
        if (loading || key === previous.current) return;
        previous.current = key;
        const target = document.querySelector<HTMLElement>(
            new URL(url, location.origin).hash || 'h1',
        );
        if (target) {
            target.tabIndex = -1;
            target.focus({ preventScroll: true });
        }
    }, [key, url, loading]);
}
