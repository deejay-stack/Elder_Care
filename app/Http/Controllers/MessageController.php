<?php

namespace App\Http\Controllers;

use App\Events\CareUpdated;
use App\Http\Requests\Care\MessageRequest;
use App\Models\Conversation;
use App\Services\Audit;
use App\Services\CareUpdates;
use App\Services\MessageInbox;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class MessageController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('messages/index', ['conversations' => MessageInbox::conversations($request->user())->latest('updated_at')->paginate(20)
            ->through(fn ($c) => ['id' => $c->id, 'service' => $c->request->service->name, 'participants' => $c->participants->pluck('name'), 'unread_count' => $c->unread_count])]);
    }

    public function show(Request $request, Conversation $conversation)
    {
        Gate::authorize('view', $conversation);
        $messages = $conversation->messages()->with('author:id,name')->orderByDesc('id')->paginate(50)->through(fn ($m) => [
            'id' => $m->id, 'body' => $m->body, 'user_id' => $m->user_id, 'author' => $m->author?->name ?? 'Former participant', 'created_at' => $m->created_at->toISOString(),
        ]);
        $watermark = $messages->getCollection()->max('id');
        if ($watermark) {
            DB::table('conversation_participants')->where('conversation_id', $conversation->id)->where('user_id', $request->user()->id)->where('last_read_message_id', '<', $watermark)->update(['last_read_message_id' => $watermark, 'last_read_at' => now()]);
        }
        Audit::record($request->user(), 'conversation.viewed', $conversation);

        return Inertia::render('messages/show', [
            'conversation' => ['id' => $conversation->id, 'request_id' => $conversation->service_request_id, 'participants' => $conversation->participants()->get(['users.id', 'name'])->pluck('name')],
            'messages' => $messages,
            'canSend' => $conversation->participants()->where('status', 'active')->count() === 2,
        ]);
    }

    public function store(MessageRequest $request, Conversation $conversation)
    {
        Gate::authorize('view', $conversation);
        DB::transaction(function () use ($request, $conversation) {
            $conversation = Conversation::lockForUpdate()->findOrFail($conversation->id);
            Gate::authorize('view', $conversation);
            if ($conversation->participants()->where('status', 'active')->count() !== 2) {
                throw ValidationException::withMessages(['body' => 'The other participant is currently unavailable.']);
            }
            $existing = $conversation->messages()->where('user_id', $request->user()->id)->where('submission_token', $request->validated('submission_token'))->exists();
            if ($existing) {
                return;
            }
            $message = $conversation->messages()->create(['user_id' => $request->user()->id, ...$request->validated()]);
            $conversation->touch();
            event(new CareUpdated('conversation', $conversation->id));
            Audit::record($request->user(), 'message.sent', $message);
            CareUpdates::send($conversation->participants()->where('users.id', '!=', $request->user()->id)->get(), 'New care coordination message', '/messages/'.$conversation->id);
        }, 5);

        return back()->with('success', 'Message saved.');
    }
}
