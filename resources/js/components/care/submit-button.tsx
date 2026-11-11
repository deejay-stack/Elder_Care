import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';

export function SubmitButton({
    processing,
    disabled,
    children,
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { processing: boolean }) {
    return (
        <button
            {...props}
            disabled={processing || disabled}
            aria-busy={processing}
        >
            {processing && (
                <LoaderCircle
                    className="care-spinner"
                    size={18}
                    aria-hidden="true"
                />
            )}
            {children}
        </button>
    );
}
