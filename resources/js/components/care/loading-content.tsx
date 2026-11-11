import { LoaderCircle } from 'lucide-react';

export function LoadingContent({
    destination,
}: {
    destination: string | null;
}) {
    if (!destination) return null;
    const cards = /caregivers|elderly|dashboard|^\/admin$/.test(destination);
    return (
        <div className="care-loading-content" role="status" aria-live="polite">
            <p>
                <LoaderCircle
                    className="care-spinner"
                    size={20}
                    aria-hidden="true"
                />
                Loading{' '}
                {destination.includes('caregivers')
                    ? 'caregiver information'
                    : destination.includes('messages')
                      ? 'conversation'
                      : destination.includes('reports')
                        ? 'report'
                        : destination.includes('appointments')
                          ? 'schedule'
                          : 'page'}
                …
            </p>
            <div
                className={cards ? 'care-skeleton-grid' : 'care-skeleton-list'}
                aria-hidden="true"
            >
                {Array.from({ length: cards ? 3 : 4 }, (_, index) => (
                    <div className="care-skeleton-card" key={index}>
                        <span className="care-skeleton care-skeleton-short" />
                        <span className="care-skeleton" />
                        <span className="care-skeleton" />
                    </div>
                ))}
            </div>
        </div>
    );
}
