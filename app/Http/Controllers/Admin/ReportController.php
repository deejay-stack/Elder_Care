<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Services\Audit;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function __invoke(Request $request)
    {
        $data = $request->validate(['from' => 'nullable|date_format:Y-m-d', 'to' => 'nullable|date_format:Y-m-d|after_or_equal:from', 'status' => 'nullable|in:scheduled,in_progress,completed,cancelled', 'export' => 'nullable|in:csv']);
        $from = $data['from'] ?? now('Asia/Manila')->startOfMonth()->toDateString();
        $to = $data['to'] ?? now('Asia/Manila')->toDateString();
        $start = CarbonImmutable::parse($from, 'Asia/Manila')->startOfDay()->utc();
        $end = CarbonImmutable::parse($to, 'Asia/Manila')->addDay()->startOfDay()->utc();
        abort_if($end <= $start, 422, 'Choose a valid date range.');
        $query = Appointment::with(['caregiver.user', 'request.service'])->withCount('activities')
            ->where('starts_at', '>=', $start)->where('starts_at', '<', $end)
            ->when($data['status'] ?? null, fn ($q, $status) => $q->where('status', $status));
        if (($data['export'] ?? '') === 'csv') {
            Audit::record($request->user(), 'report.exported', new Appointment, ['from' => $from, 'to' => $to]);

            return response()->streamDownload(function () use ($query) {
                $output = fopen('php://output', 'w');
                fputcsv($output, ['Appointment', 'Caregiver', 'Service', 'Start (Asia/Manila)', 'End (Asia/Manila)', 'Status', 'Activity records'], ',', '"', '');
                $query->orderBy('id')->chunkById(200, function ($rows) use ($output) {
                    foreach ($rows as $row) {
                        $cells = [$row->id, $row->caregiver->user?->name ?? 'Inactive caregiver', $row->request->service->name, $row->starts_at->timezone('Asia/Manila')->format('Y-m-d H:i'), $row->ends_at->timezone('Asia/Manila')->format('Y-m-d H:i'), $row->status, $row->activities_count];
                        fputcsv($output, array_map(fn ($cell) => preg_match('/^[=+\-@\t\r]/', (string) $cell) ? "'".$cell : $cell, $cells), ',', '"', '');
                    }
                });
                fclose($output);
            }, 'care-appointments-'.$from.'-'.$to.'.csv', ['Content-Type' => 'text/csv; charset=UTF-8', 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-store']);
        }
        $summary = (clone $query)->reorder()->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->get()->map->only(['status', 'total']);

        return Inertia::render('admin/reports', ['filters' => ['from' => $from, 'to' => $to, 'status' => $data['status'] ?? ''], 'summary' => $summary,
            'records' => $query->orderByDesc('starts_at')->paginate(25)->withQueryString()->through(fn ($a) => ['id' => $a->id, 'caregiver' => $a->caregiver->user?->name ?? 'Inactive caregiver', 'service' => $a->request->service->name, 'starts_at' => $a->starts_at->toISOString(), 'status' => $a->status, 'activities_count' => $a->activities_count])]);
    }
}
