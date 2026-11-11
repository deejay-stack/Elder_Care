import { SubmitButton } from '@/components/care/submit-button';
import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import { Title, Field, Errors } from '@/components/care/ui';
import { weekdays } from '@/lib/care';
type Day = { weekday: number; starts_at: string; ends_at: string };
export default function Availability({
    days,
    unavailableDates,
}: {
    days: Day[];
    unavailableDates: string[];
}) {
    const form = useForm({
        days: days.map((d) => ({
            ...d,
            starts_at: d.starts_at.slice(0, 5),
            ends_at: d.ends_at.slice(0, 5),
        })),
        unavailable_dates: unavailableDates,
    });
    const [date, setDate] = useState('');
    function update(day: number, key: 'starts_at' | 'ends_at', value: string) {
        form.setData(
            'days',
            form.data.days.map((d) =>
                d.weekday === day ? { ...d, [key]: value } : d,
            ),
        );
    }
    return (
        <>
            <Title
                title="My availability"
                description="Choose weekly hours and unavailable dates. All schedules use Asia/Manila time."
            />
            <form
                className="care-card care-form"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.put('/caregiver/availability', {
                        preserveScroll: true,
                    });
                }}
            >
                <Errors errors={form.errors} />
                <h2>Weekly available hours</h2>
                <p>
                    Confirmed appointments must continue to fit your available
                    hours. Resolve an appointment change before removing its
                    time.
                </p>
                {weekdays.map((name, i) => {
                    const day = form.data.days.find((d) => d.weekday === i);
                    return (
                        <fieldset key={name}>
                            <legend>
                                <label className="care-check">
                                    <input
                                        type="checkbox"
                                        checked={!!day}
                                        onChange={(e) =>
                                            form.setData(
                                                'days',
                                                e.target.checked
                                                    ? [
                                                          ...form.data.days,
                                                          {
                                                              weekday: i,
                                                              starts_at:
                                                                  '09:00',
                                                              ends_at: '17:00',
                                                          },
                                                      ]
                                                    : form.data.days.filter(
                                                          (d) =>
                                                              d.weekday !== i,
                                                      ),
                                            )
                                        }
                                    />
                                    {name}
                                </label>
                            </legend>
                            {day && (
                                <div className="care-form-grid">
                                    <Field label={`${name} start time`}>
                                        <input
                                            type="time"
                                            required
                                            value={day.starts_at}
                                            onChange={(e) =>
                                                update(
                                                    i,
                                                    'starts_at',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field label={`${name} end time`}>
                                        <input
                                            type="time"
                                            required
                                            value={day.ends_at}
                                            onChange={(e) =>
                                                update(
                                                    i,
                                                    'ends_at',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </Field>
                                </div>
                            )}
                        </fieldset>
                    );
                })}
                <h2>Unavailable dates</h2>
                <div className="care-form-grid">
                    <Field label="Add an unavailable date">
                        <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                        />
                    </Field>
                    <button
                        className="care-button secondary"
                        type="button"
                        disabled={
                            !date || form.data.unavailable_dates.includes(date)
                        }
                        onClick={() => {
                            form.setData('unavailable_dates', [
                                ...form.data.unavailable_dates,
                                date,
                            ]);
                            setDate('');
                        }}
                    >
                        Add date
                    </button>
                </div>
                {form.data.unavailable_dates.map((d) => (
                    <div className="care-row" key={d}>
                        <span>{d}</span>
                        <button
                            className="care-button secondary"
                            type="button"
                            aria-label={`Remove unavailable date ${d}`}
                            onClick={() =>
                                form.setData(
                                    'unavailable_dates',
                                    form.data.unavailable_dates.filter(
                                        (x) => x !== d,
                                    ),
                                )
                            }
                        >
                            Remove
                        </button>
                    </div>
                ))}
                <SubmitButton
                    processing={form.processing}
                    className="care-button"
                    disabled={form.processing}
                >
                    {form.processing ? 'Saving…' : 'Save availability'}
                </SubmitButton>
            </form>
        </>
    );
}
