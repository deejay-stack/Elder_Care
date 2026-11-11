<?php

namespace App\Http\Requests\Care;

use Illuminate\Foundation\Http\FormRequest;

class TransitionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [

            'action' => ['required', 'in:accept,decline,cancel,start,complete,reschedule,approve_reschedule,reject_reschedule'],
            'starts_at' => ['required_if:action,reschedule', 'nullable', 'date_format:Y-m-d\\TH:i'],
            'ends_at' => ['required_if:action,reschedule', 'nullable', 'date_format:Y-m-d\\TH:i', 'after:starts_at'],
            'reason' => ['required_if:action,decline,cancel,reschedule,reject_reschedule', 'nullable', 'string', 'max:1000'],
        ];
    }
}
