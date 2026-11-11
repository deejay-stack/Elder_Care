import { Link, useForm, usePage } from '@inertiajs/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
    ArrowDown,
    CheckCheck,
    MessageCircle,
    Send,
    Wifi,
    WifiOff,
} from 'lucide-react';
import { Title, Field, Errors, Pagination } from '@/components/care/ui';
import { SubmitButton } from '@/components/care/submit-button';
import { careTime, freshToken } from '@/lib/care';
import type { Paginated } from '@/types/care';
import { useCareLive } from '@/hooks/use-care-live';
import { useNetworkStatus } from '@/hooks/use-network-status';

type Message = {
    id: number;
    user_id: number;
    author: string;
    body: string;
    created_at: string;
};
export default function Conversation({
    conversation,
    messages,
    canSend,
}: {
    conversation: { id: number; request_id: number; participants: string[] };
    messages: Paginated<Message>;
    canSend: boolean;
}) {
    const { auth } = usePage().props;
    const form = useForm({ body: '', submission_token: freshToken() });
    const live = useCareLive(`conversation.${conversation.id}`);
    const online = useNetworkStatus();
    const reduced = useReducedMotion();
    const history = useRef<HTMLDivElement>(null);
    const following = useRef(true);
    const latest = messages.data[0];
    const initialized = useRef(false);
    const [hasNew, setHasNew] = useState(false);
    const [failed, setFailed] = useState(false);
    const [feedback, setFeedback] = useState('');
    const scrollToLatest = () => {
        const element = history.current;
        if (element)
            element.scrollTo({
                top: element.scrollHeight,
                behavior: reduced ? 'instant' : 'smooth',
            });
        following.current = true;
        setHasNew(false);
    };
    useLayoutEffect(() => {
        const element = history.current;
        if (!element) return;
        if ((messages.current_page ?? 1) > 1) return;
        if (
            !initialized.current ||
            following.current ||
            latest?.user_id === auth.user.id
        ) {
            element.scrollTo({
                top: element.scrollHeight,
                behavior:
                    !initialized.current || reduced ? 'instant' : 'smooth',
            });
            initialized.current = true;
        } else setHasNew(true);
    }, [
        latest?.id,
        latest?.user_id,
        auth.user.id,
        reduced,
        messages.current_page,
    ]);
    const send = () =>
        form.post(`/messages/${conversation.id}`, {
            preserveScroll: true,
            onBefore: () => {
                setFailed(false);
                setFeedback('');
            },
            onSuccess: () => {
                form.reset('body');
                form.setData('submission_token', freshToken());
                setFeedback('Message saved.');
            },
            onError: () => {
                setFailed(true);
                setFeedback(
                    'Your message was not confirmed. Check the error and retry. Your draft is still here.',
                );
            },
            onNetworkError: () => {
                setFailed(true);
                setFeedback(
                    'Your message was not confirmed. Reconnect and retry; your draft is still here.',
                );
                return false;
            },
            onHttpException: () => {
                setFailed(true);
                setFeedback(
                    'Your message was not confirmed. Please retry when the service is available.',
                );
                return false;
            },
        });
    return (
        <>
            <Title
                title="Care coordination"
                description={conversation.participants.join(' · ')}
                action={
                    <Link
                        className="care-button secondary"
                        href={`/requests/${conversation.request_id}`}
                    >
                        View care request
                    </Link>
                }
            />
            <p className="care-note">
                Private participant conversation. Contact appropriate emergency
                services directly for urgent concerns.
            </p>
            <p className="care-status-line" role="status">
                {live ? (
                    <Wifi size={16} aria-hidden="true" />
                ) : (
                    <WifiOff size={16} aria-hidden="true" />
                )}
                {live
                    ? 'Live updates connected'
                    : 'Updates checked automatically; messages remain saved'}
            </p>
            <div className="care-card">
                <div
                    className="care-chat"
                    role="log"
                    aria-label="Message history"
                    aria-live="polite"
                    tabIndex={0}
                    ref={history}
                    onScroll={() => {
                        const element = history.current;
                        if (element)
                            following.current =
                                element.scrollHeight -
                                    element.scrollTop -
                                    element.clientHeight <
                                70;
                    }}
                >
                    {[...messages.data].reverse().map((message) => (
                        <article
                            key={message.id}
                            className={`care-message ${message.user_id === auth.user.id ? 'mine' : ''}`}
                        >
                            <small>
                                {message.author} ·{' '}
                                {careTime(message.created_at)}
                            </small>
                            <p>{message.body}</p>
                        </article>
                    ))}
                    {!messages.data.length && (
                        <div className="care-empty care-chat-empty">
                            <MessageCircle size={28} aria-hidden="true" />
                            <p>
                                No messages yet. Share the practical details
                                needed for this care arrangement.
                            </p>
                        </div>
                    )}
                </div>
                {hasNew && (
                    <button
                        type="button"
                        className="care-button secondary care-new-messages"
                        onClick={scrollToLatest}
                    >
                        <ArrowDown size={17} aria-hidden="true" />
                        New messages — jump to latest
                    </button>
                )}
                <Pagination page={messages} />
                {canSend ? (
                    <form
                        className="care-form"
                        onSubmit={(event) => {
                            event.preventDefault();
                            send();
                        }}
                    >
                        <Errors errors={form.errors} />
                        <Field label="Your message" error={form.errors.body}>
                            <textarea
                                required
                                maxLength={4000}
                                placeholder="Share a practical care update…"
                                value={form.data.body}
                                onChange={(event) =>
                                    form.setData('body', event.target.value)
                                }
                            />
                        </Field>
                        <SubmitButton
                            className="care-button"
                            processing={form.processing}
                            disabled={!online}
                        >
                            <Send size={17} aria-hidden="true" />
                            {form.processing
                                ? 'Saving message…'
                                : failed
                                  ? 'Retry message'
                                  : 'Send message'}
                        </SubmitButton>
                        {feedback && (
                            <p
                                className="care-send-feedback"
                                role={failed ? 'alert' : 'status'}
                            >
                                {!failed && (
                                    <CheckCheck size={16} aria-hidden="true" />
                                )}
                                {feedback}
                            </p>
                        )}
                    </form>
                ) : (
                    <p>
                        The other participant is currently unavailable. Your
                        saved conversation remains available.
                    </p>
                )}
            </div>
        </>
    );
}
