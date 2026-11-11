import { AlertTriangle, LoaderCircle } from 'lucide-react';
import { useRef } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

export function ConfirmAction({
    open,
    onOpenChange,
    title,
    description,
    action,
    onConfirm,
    processing = false,
}: {
    open: boolean;
    onOpenChange: (value: boolean) => void;
    title: string;
    description: string;
    action: string;
    onConfirm: () => void;
    processing?: boolean;
}) {
    const returnFocus = useRef<HTMLElement | null>(null);
    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!processing) onOpenChange(value);
            }}
        >
            <DialogContent
                className="care-confirm-dialog"
                onOpenAutoFocus={(event) => {
                    returnFocus.current = document.activeElement as HTMLElement;
                    event.preventDefault();
                    document.getElementById('care-confirm-back')?.focus();
                }}
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    if (returnFocus.current?.isConnected)
                        returnFocus.current.focus();
                }}
            >
                <DialogHeader>
                    <div className="care-confirm-symbol">
                        <AlertTriangle size={24} aria-hidden="true" />
                    </div>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <button
                        id="care-confirm-back"
                        className="care-button secondary"
                        disabled={processing}
                        onClick={() => onOpenChange(false)}
                    >
                        Go back
                    </button>
                    <button
                        className="care-button danger"
                        disabled={processing}
                        onClick={onConfirm}
                    >
                        {processing && (
                            <LoaderCircle
                                className="care-spinner"
                                size={18}
                                aria-hidden="true"
                            />
                        )}
                        {processing ? 'Updating…' : action}
                    </button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
