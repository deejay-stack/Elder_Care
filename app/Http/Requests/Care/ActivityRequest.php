<?php

namespace App\Http\Requests\Care;

use Illuminate\Foundation\Http\FormRequest;

class ActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [

            'note' => ['required', 'string', 'min:3', 'max:2000'],
            'care_task_id' => ['nullable', 'integer', 'exists:care_tasks,id'],
            'task_status' => ['required_with:care_task_id', 'nullable', 'in:pending,in_progress,completed'],
        ];
    }
}
