import { Link } from '@inertiajs/react';
import { Title, BookingList, Pagination, Empty } from '@/components/care/ui';
import { careDay, weekdays } from '@/lib/care';
import type { Appointment, Paginated } from '@/types/care';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, List, CalendarDays } from 'lucide-react';
export default function Appointments({
    appointments,
    calendarItems,
    month,
    view,
}: {
    appointments: Paginated<Appointment>;
    calendarItems: Appointment[];
    month: string;
    view: string;
}) {
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const today = careDay(new Date().toISOString());
    const [year, number] = month.split('-').map(Number);
    const first = new Date(Date.UTC(year, number - 1, 1)).getUTCDay();
    const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
    const previous = new Date(Date.UTC(year, number - 2, 1))
        .toISOString()
        .slice(0, 7);
    const next = new Date(Date.UTC(year, number, 1)).toISOString().slice(0, 7);
    return (
        <>
            <Title
                title="Appointments"
                description="Your confirmed arrangements and care history, in Philippine time."
                action={
                    <div className="care-actions" style={{ marginTop: 0 }}>
                        <Link
                            className={`care-button ${view === 'list' ? '' : 'secondary'}`}
                            href="/appointments"
                        >
                            <List size={18} aria-hidden="true" />
                            List
                        </Link>
                        <Link
                            className={`care-button ${view === 'calendar' ? '' : 'secondary'}`}
                            href={`/appointments?view=calendar&month=${month}`}
                        >
                            <CalendarDays size={18} aria-hidden="true" />
                            Calendar
                        </Link>
                    </div>
                }
            />
            {view === 'calendar' ? (
                <>
                    <div className="care-section-bar">
                        <Link
                            href={`/appointments?view=calendar&month=${previous}`}
                            preserveState
                        >
                            <ChevronLeft size={17} aria-hidden="true" />
                            Previous month
                        </Link>
                        <h2>{month}</h2>
                        <Link
                            href={`/appointments?view=calendar&month=${next}`}
                            preserveState
                        >
                            Next month
                            <ChevronRight size={17} aria-hidden="true" />
                        </Link>
                    </div>
                    <div
                        className="care-table-wrap"
                        tabIndex={0}
                        aria-label="Monthly appointment calendar"
                    >
                        <div
                            className="care-calendar care-calendar-month"
                            key={month}
                        >
                            {weekdays.map((d) => (
                                <div className="day-heading" key={d}>
                                    {d.slice(0, 3)}
                                </div>
                            ))}
                            {Array.from({ length: first }, (_, i) => (
                                <div key={`blank-${i}`} />
                            ))}
                            {Array.from({ length: days }, (_, i) => {
                                const day = `${month}-${String(i + 1).padStart(2, '0')}`;
                                return (
                                    <div
                                        key={day}
                                        aria-current={
                                            today === day ? 'date' : undefined
                                        }
                                        className={
                                            selectedDate === day
                                                ? 'care-day-selected'
                                                : undefined
                                        }
                                    >
                                        <button
                                            type="button"
                                            className="care-calendar-day-button"
                                            aria-label={`View appointments for ${day}`}
                                            aria-pressed={selectedDate === day}
                                            onClick={() => setSelectedDate(day)}
                                        >
                                            {i + 1}
                                        </button>
                                        {calendarItems
                                            .filter(
                                                (a) =>
                                                    careDay(a.starts_at) ===
                                                    day,
                                            )
                                            .map((a) => (
                                                <Link
                                                    key={a.appointment_id}
                                                    href={`/appointments/${a.appointment_id}`}
                                                >
                                                    {a.service} ·{' '}
                                                    {a.appointment_status.replaceAll(
                                                        '_',
                                                        ' ',
                                                    )}
                                                </Link>
                                            ))}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    {selectedDate?.startsWith(month) && (
                        <section
                            className="care-card care-day-agenda"
                            aria-live="polite"
                        >
                            <h2>Appointments for {selectedDate}</h2>
                            {calendarItems.some(
                                (item) =>
                                    careDay(item.starts_at) === selectedDate,
                            ) ? (
                                <BookingList
                                    bookings={calendarItems.filter(
                                        (item) =>
                                            careDay(item.starts_at) ===
                                            selectedDate,
                                    )}
                                    appointmentLinks
                                />
                            ) : (
                                <p>
                                    No appointments are recorded for this date.
                                </p>
                            )}
                        </section>
                    )}
                </>
            ) : appointments.data.length ? (
                <>
                    <BookingList
                        bookings={appointments.data}
                        appointmentLinks
                    />
                    <Pagination page={appointments} />
                </>
            ) : (
                <Empty
                    title="Your care calendar is clear."
                    description="Accepted service requests will appear as confirmed appointments. Completed and cancelled arrangements remain in your history."
                />
            )}
        </>
    );
}
