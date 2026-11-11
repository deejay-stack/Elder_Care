<?php

namespace App\Services;

use App\Models\CaregiverProfile;
use Carbon\CarbonImmutable;

class CaregiverDirectory
{
    public function query(array $filters)
    {
        $query = CaregiverProfile::eligible()->with(['user:id,name', 'skills', 'services', 'availability', 'credentials' => fn ($q) => $q->where('status', 'approved')]);
        $query->when($filters['q'] ?? null, fn ($q, $name) => $q->whereHas('user', fn ($u) => $u->where('name', 'like', '%'.$name.'%')))
            ->when($filters['area'] ?? null, fn ($q, $area) => $q->where('service_area', 'like', '%'.$area.'%'))
            ->when($filters['experience'] ?? null, fn ($q, $years) => $q->where('years_experience', '>=', $years))
            ->when($filters['skill'] ?? null, fn ($q, $skill) => $q->whereHas('skills', fn ($s) => $s->where('skills.id', $skill)))
            ->when($filters['service'] ?? null, fn ($q, $service) => $q->whereHas('services', fn ($s) => $s->where('care_services.id', $service)->where('active', true)))
            ->when($filters['qualification'] ?? null, fn ($q, $text) => $q->whereHas('credentials', fn ($c) => $c->where('status', 'approved')->where('title', 'like', '%'.$text.'%')));
        if (! empty($filters['date'])) {
            $start = CarbonImmutable::parse($filters['date'].' '.$filters['from'], 'Asia/Manila');
            $end = CarbonImmutable::parse($filters['date'].' '.$filters['to'], 'Asia/Manila');
            $query->whereHas('availability', fn ($q) => $q->where('weekday', $start->dayOfWeek)->where('starts_at', '<=', $start->format('H:i:s'))->where('ends_at', '>=', $end->format('H:i:s')))
                ->whereDoesntHave('unavailableDates', fn ($q) => $q->where('date', $filters['date']))
                ->whereDoesntHave('appointments', fn ($q) => $q->whereIn('status', ['scheduled', 'in_progress'])->where('starts_at', '<', $end->utc())->where('ends_at', '>', $start->utc()));
        }

        return $query;
    }

    public function card(CaregiverProfile $profile): array
    {
        return [
            'id' => $profile->id, 'name' => $profile->user?->name ?? 'Caregiver',
            'biography' => $profile->biography, 'service_area' => $profile->service_area,
            'years_experience' => $profile->years_experience, 'is_demo' => $profile->is_demo,
            'photo_url' => $profile->photo_path ? '/caregivers/'.$profile->id.'/photo' : null,
            'skills' => $profile->skills->where('active', true)->map->only(['id', 'name'])->values(),
            'services' => $profile->services->where('active', true)->map->only(['id', 'name'])->values(),
            'qualifications' => $profile->credentials->where('status', 'approved')->map->only(['title', 'issuer'])->values(),
            'availability' => $profile->availability->map->only(['weekday', 'starts_at', 'ends_at'])->values(),
        ];
    }
}
