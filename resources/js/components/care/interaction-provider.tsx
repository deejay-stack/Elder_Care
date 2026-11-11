import { router } from '@inertiajs/react';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import { toast } from 'sonner';

export function InteractionProvider({ children }: { children: ReactNode }) {
    useEffect(
        () =>
            router.on('networkError', (event) => {
                event.preventDefault();
                toast.error('Connection interrupted', {
                    description:
                        'Your last change was not confirmed. Check your connection and retry.',
                    duration: Infinity,
                });
            }),
        [],
    );
    return (
        <LazyMotion features={domAnimation} strict>
            <MotionConfig
                reducedMotion="user"
                transition={{ duration: 0.22, ease: 'easeOut' }}
            >
                {children}
            </MotionConfig>
        </LazyMotion>
    );
}
