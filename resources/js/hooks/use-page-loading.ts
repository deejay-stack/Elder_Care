import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

export function usePageLoading() {
    const [destination, setDestination] = useState<string | null>(null);
    useEffect(() => {
        const start = router.on('start', (event) => {
            const visit = event.detail.visit;
            if (
                visit.method === 'get' &&
                !visit.async &&
                visit.url.pathname + visit.url.search !==
                    location.pathname + location.search
            )
                setDestination(visit.url.pathname);
        });
        const finish = router.on('finish', () => setDestination(null));
        return () => {
            start();
            finish();
        };
    }, []);
    return destination;
}
