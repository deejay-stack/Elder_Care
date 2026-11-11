<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\CaregiverProfile;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

class Scheduling
{
    public function calendar(CaregiverProfile $caregiver, string $month, int $duration, ?int $elderlyId = null): array
    {
        $first = CarbonImmutable::createFromFormat('!Y-m', $month, 'Asia/Manila');
        $hours = $caregiver->availability()->get()->keyBy('weekday');
        $excluded = $caregiver->unavailableDates()->whereBetween('date', [$first->toDateString(), $first->endOfMonth()->toDateString()])->pluck('date')->map(fn ($date) => substr((string) $date, 0, 10))->all();
        $busy = Appointment::whereIn('status', ['scheduled', 'in_progress'])->where('starts_at', '<', $first->addMonth()->utc())->where('ends_at', '>', $first->utc())
            ->where(fn ($q) => $q->where('caregiver_profile_id', $caregiver->id)->when($elderlyId, fn ($q) => $q->orWhere('elderly_profile_id', $elderlyId)))->get(['starts_at', 'ends_at']);
        $days = [];
        for ($day = $first; $day < $first->addMonth(); $day = $day->addDay()) {
            $date = $day->toDateString();
            $window = $hours->get($day->dayOfWeek);
            $slots = [];
            $reason = $day->endOfDay()->isPast() ? 'Past date' : (! $window ? 'Outside weekly hours' : (in_array($date, $excluded) ? 'Unavailable date' : null));
            if (! $reason) {
                $endOfWindow = CarbonImmutable::parse($date.' '.$window->ends_at, 'Asia/Manila');
                for ($start = CarbonImmutable::parse($date.' '.$window->starts_at, 'Asia/Manila'); $start->addMinutes($duration) <= $endOfWindow; $start = $start->addMinutes(30)) {
                    $end = $start->addMinutes($duration);
                    if ($start <= now() || $busy->contains(fn ($a) => $a->starts_at < $end && $a->ends_at > $start)) {
                        continue;
                    }
                    $slots[] = ['starts_at' => $start->format('Y-m-d\TH:i'), 'ends_at' => $end->format('Y-m-d\TH:i')];
                }
                if (! $slots) {
                    $reason = 'No suggested times';
                }
            }
            $days[] = ['date' => $date, 'available' => count($slots) > 0, 'reason' => $reason, 'slots' => $slots];
        }

        return ['month' => $month, 'duration' => $duration, 'days' => $days];
    }

    public function instant(string $local): CarbonImmutable
    {
        try {
            return CarbonImmutable::createFromFormat('!Y-m-d\TH:i', $local, 'Asia/Manila')->utc();
        } catch (\Throwable $error) {
            throw ValidationException::withMessages(['starts_at' => 'Enter a valid date and time in Philippine time.']);
        }
    }

    public function assertHours(CaregiverProfile $caregiver, CarbonImmutable $start, CarbonImmutable $end): void
    {
        $localStart = $start->setTimezone('Asia/Manila');
        $localEnd = $end->setTimezone('Asia/Manila');
        $hours = $caregiver->availability()->where('weekday', $localStart->dayOfWeek)
            ->where('starts_at', '<=', $localStart->format('H:i:s'))
            ->where('ends_at', '>=', $localEnd->format('H:i:s'))->exists();
        if ($end <= $start || ! $localStart->isSameDay($localEnd) || ! $hours
            || $caregiver->unavailableDates()->where('date', $localStart->toDateString())->exists()) {
            throw ValidationException::withMessages(['starts_at' => 'Choose a time within the caregiver’s available hours on one Philippine calendar day.']);
        }
    }

    /** Caller must hold the caregiver profile and elderly profile row locks. */
    public function assertSlot(CaregiverProfile $caregiver, int $elderlyId, CarbonImmutable $start, CarbonImmutable $end, ?int $ignore = null): void
    {
        if ($start <= now()) {
            throw ValidationException::withMessages(['starts_at' => 'Choose a future time in Philippine time.']);
        }
        $this->assertHours($caregiver, $start, $end);
        $conflict = Appointment::whereIn('status', ['scheduled', 'in_progress'])
            ->where('starts_at', '<', $end)->where('ends_at', '>', $start)
            ->where(fn ($query) => $query->where('caregiver_profile_id', $caregiver->id)->orWhere('elderly_profile_id', $elderlyId))
            ->when($ignore, fn ($query) => $query->where('id', '!=', $ignore))->exists();
        if ($conflict) {
            throw ValidationException::withMessages(['starts_at' => 'That time conflicts with a confirmed appointment. Please choose another time.']);
        }
    }
}
