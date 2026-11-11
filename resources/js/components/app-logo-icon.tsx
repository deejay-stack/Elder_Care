import type { SVGAttributes } from 'react';
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <path
                d="M16 27 4.8 16a7 7 0 0 1 9.9-9.9L16 7.4l1.3-1.3a7 7 0 0 1 9.9 9.9Z"
                stroke="currentColor"
                strokeWidth="2.2"
                fill="none"
            />
            <path
                d="m8 16 4 2 4-5 4 5 4-2"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
            />
        </svg>
    );
}
