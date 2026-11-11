<?php

namespace App\Http\Requests\Care;

use Illuminate\Foundation\Http\FormRequest;

class BookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [

            'elderly_profile_id' => ['required', 'integer', 'exists:elderly_profiles,id'],
            'caregiver_profile_id' => ['required', 'integer', 'exists:caregiver_profiles,id'],
            'care_service_id' => ['required', 'integer', 'exists:care_services,id'],
            'requirements' => ['required', 'string', 'min:10', 'max:4000'],
            'starts_at' => ['required', 'date_format:Y-m-d\\TH:i'],
            'ends_at' => ['required', 'date_format:Y-m-d\\TH:i', 'after:starts_at'],
            'submission_token' => ['required', 'uuid'],
        ];
    }
}
