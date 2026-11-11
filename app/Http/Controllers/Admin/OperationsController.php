<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\CareService;
use App\Models\Conversation;
use App\Models\Skill;
use App\Models\SystemSetting;
use App\Services\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class OperationsController extends Controller
{
    public function audit(Request $request)
    {
        $data = $request->validate(['action' => 'nullable|string|max:100']);

        return Inertia::render('admin/audit', ['logs' => AuditLog::with('actor:id,name')->when($data['action'] ?? null, fn ($q, $action) => $q->where('action', 'like', '%'.$action.'%'))->latest()->paginate(30)->withQueryString()->through(fn ($a) => ['id' => $a->id, 'actor' => $a->actor?->name ?? 'System / former account', 'action' => $a->action, 'subject_type' => $a->subject_type, 'subject_id' => $a->subject_id, 'metadata' => $a->metadata, 'created_at' => $a->created_at->toISOString()]), 'filterAction' => $data['action'] ?? '']);
    }

    public function communications()
    {
        return Inertia::render('admin/communications', ['conversations' => Conversation::withCount(['messages', 'participants'])->latest('updated_at')->paginate(25)->through(fn ($c) => $c->only(['id', 'service_request_id', 'messages_count', 'participants_count', 'updated_at']))]);
    }

    public function settings()
    {
        return Inertia::render('admin/settings', ['services' => CareService::orderBy('name')->get(), 'skills' => Skill::orderBy('name')->get(), 'supportEmail' => SystemSetting::find('support_email')?->value ?? '']);
    }

    public function updateSettings(Request $request)
    {
        $data = $request->validate(['support_email' => 'nullable|email|max:150']);
        $setting = SystemSetting::updateOrCreate(['key' => 'support_email'], ['value' => $data['support_email'] ?? '']);
        Audit::record($request->user(), 'settings.updated', $setting);

        return back()->with('success', 'Support contact updated.');
    }

    public function catalog(Request $request)
    {
        $data = $request->validate(['kind' => 'required|in:service,skill', 'id' => 'nullable|integer', 'name' => 'required|string|max:100', 'description' => 'nullable|string|max:500', 'active' => 'required|boolean']);
        $model = $data['kind'] === 'service' ? CareService::class : Skill::class;
        $request->validate(['name' => [Rule::unique((new $model)->getTable(), 'name')->ignore($data['id'] ?? null)]]);
        DB::transaction(function () use ($request, $data, $model) {
            $record = empty($data['id']) ? new $model : $model::lockForUpdate()->findOrFail($data['id']);
            $record->fill(collect($data)->only(['name', 'description', 'active'])->all());
            $record->save();
            Audit::record($request->user(), 'catalog.updated', $record);
        });

        return back()->with('success', 'Catalog updated.');
    }
}
