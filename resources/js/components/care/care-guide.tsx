import { ChevronDown, Info } from 'lucide-react';
import type { ReactNode } from 'react';

export function CareGuide({ children }: { children: ReactNode }) {
    return (
        <details className="care-card care-guide">
            <summary>
                <Info size={20} aria-hidden="true" />
                <span>A little guidance for your workspace</span>
                <ChevronDown size={19} aria-hidden="true" />
            </summary>
            <div>{children}</div>
        </details>
    );
}
