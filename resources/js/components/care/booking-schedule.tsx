import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Clock3,
    RefreshCw,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { careDay, weekdays } from '@/lib/care';

type Slot = { starts_at: string; ends_at: string };
type Day = {
    date: string;
    available: boolean;
    reason: string | null;
    slots: Slot[];
};
const time = (value: string) =>
    new Intl.DateTimeFormat('en-PH', {
        timeZone: 'Asia/Manila',
        hour: 'numeric',
        minute: '2-digit',
    }).format(new Date(value + '+08:00'));
export function BookingSchedule({
    caregiverId,
    elderlyId,
    startsAt,
    onSelect,
}: {
    caregiverId: number;
    elderlyId: string;
    startsAt: string;
    onSelect: (slot: Slot) => void;
}) {
    const today = careDay(new Date().toISOString());
    const [selected, setSelected] = useState(startsAt.slice(0, 10) || today);
    const [month, setMonth] = useState(selected.slice(0, 7));
    const [duration, setDuration] = useState('60');
    const [calendar, setCalendar] = useState<{
        month: string;
        days: Day[];
    } | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError(false);
        const query = new URLSearchParams({
            month,
            duration,
            ...(elderlyId ? { elderly_id: elderlyId } : {}),
        });
        fetch(`/caregivers/${caregiverId}/availability-calendar?${query}`, {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
        })
            .then((response) => {
                if (!response.ok) throw new Error('Availability unavailable');
                return response.json();
            })
            .then((data) => setCalendar(data))
            .catch(() => {
                if (!controller.signal.aborted) setError(true);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });
        return () => controller.abort();
    }, [caregiverId, month, duration, elderlyId, retry]);
    const [year, number] = month.split('-').map(Number);
    const first = new Date(Date.UTC(year, number - 1, 1)).getUTCDay();
    const move = (amount: number) =>
        setMonth(
            new Date(Date.UTC(year, number - 1 + amount, 1))
                .toISOString()
                .slice(0, 7),
        );
    const current = calendar?.days.find((day) => day.date === selected);
    const title = new Intl.DateTimeFormat('en-PH', {
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Manila',
    }).format(new Date(month + '-01T12:00:00+08:00'));
    return (
        <section
            className="care-schedule-picker"
            aria-label="Choose an available care time"
        >
            <div className="care-section-bar">
                <h2>
                    <CalendarDays size={21} aria-hidden="true" />
                    Find an available time
                </h2>
                <span className="care-eyebrow">Philippine time</span>
            </div>
            <p className="care-note">
                Suggested times reflect saved hours, time off and confirmed
                appointments
                {elderlyId ? ', including this family member’s schedule' : ''}.
                Availability is checked again when you submit and the caregiver
                accepts.
            </p>
            <div className="care-form-grid">
                <label className="care-field">
                    <span>Care date</span>
                    <input
                        type="date"
                        min={today}
                        value={selected}
                        onChange={(event) => {
                            if (event.target.value) {
                                setSelected(event.target.value);
                                setMonth(event.target.value.slice(0, 7));
                            }
                        }}
                    />
                </label>
                <label className="care-field">
                    <span>Suggested service length</span>
                    <select
                        value={duration}
                        onChange={(event) => setDuration(event.target.value)}
                    >
                        {[30, 60, 90, 120, 180, 240].map((minutes) => (
                            <option value={minutes} key={minutes}>
                                {minutes} minutes
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <div className="care-picker-month">
                <button
                    type="button"
                    className="care-icon"
                    onClick={() => move(-1)}
                    aria-label="Previous availability month"
                >
                    <ChevronLeft aria-hidden="true" />
                </button>
                <h3 aria-live="polite">{title}</h3>
                <button
                    type="button"
                    className="care-icon"
                    onClick={() => move(1)}
                    aria-label="Next availability month"
                >
                    <ChevronRight aria-hidden="true" />
                </button>
            </div>
            {error ? (
                <div className="care-errors" role="alert">
                    Available times could not be loaded. You can retry or enter
                    an exact time below.
                    <button
                        type="button"
                        className="care-button secondary"
                        onClick={() => setRetry((value) => value + 1)}
                    >
                        <RefreshCw size={17} aria-hidden="true" />
                        Retry available times
                    </button>
                </div>
            ) : (
                <div
                    className="care-date-grid"
                    aria-busy={loading}
                    aria-label="Caregiver availability calendar"
                >
                    {weekdays.map((day) => (
                        <span
                            className="care-date-heading"
                            key={day}
                            aria-label={day}
                        >
                            {day.slice(0, 2)}
                        </span>
                    ))}
                    {loading || calendar?.month !== month ? (
                        Array.from({ length: 35 }, (_, i) => (
                            <span
                                className="care-skeleton care-date-placeholder"
                                key={i}
                                aria-hidden="true"
                            />
                        ))
                    ) : (
                        <>
                            {Array.from({ length: first }, (_, i) => (
                                <span key={`empty-${i}`} aria-hidden="true" />
                            ))}
                            {calendar.days.map((day) => (
                                <button
                                    key={day.date}
                                    type="button"
                                    disabled={!day.available}
                                    aria-label={`${day.date}: ${day.available ? 'available times' : day.reason}`}
                                    aria-pressed={selected === day.date}
                                    aria-current={
                                        today === day.date ? 'date' : undefined
                                    }
                                    onClick={() => setSelected(day.date)}
                                >
                                    {Number(day.date.slice(-2))}
                                    <span
                                        className="care-available-dot"
                                        aria-hidden="true"
                                    />
                                </button>
                            ))}
                        </>
                    )}
                </div>
            )}
            <div className="care-calendar-key">
                <span>
                    <i aria-hidden="true" />
                    Suggested times available
                </span>
                <span>Faded dates: no suggested times</span>
            </div>
            <div className="care-time-options" aria-live="polite">
                <h3>
                    <Clock3 size={18} aria-hidden="true" />
                    Suggested times for {selected}
                </h3>
                {loading ? (
                    <p role="status">Checking available times…</p>
                ) : current?.slots.length ? (
                    <div className="care-slot-list">
                        {current.slots.map((slot) => (
                            <button
                                type="button"
                                key={slot.starts_at}
                                aria-pressed={startsAt === slot.starts_at}
                                onClick={() => onSelect(slot)}
                            >
                                {time(slot.starts_at)} – {time(slot.ends_at)}
                            </button>
                        ))}
                    </div>
                ) : (
                    <p className="care-note">
                        {current?.reason ??
                            'Select a date in the displayed month.'}{' '}
                        Choose another date or enter a specific time below.
                    </p>
                )}
            </div>
        </section>
    );
}
