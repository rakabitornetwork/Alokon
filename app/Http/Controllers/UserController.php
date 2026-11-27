<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Http\Requests\UserRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\FormOptions;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request, FormOptions $options): Response
    {
        $search = $request->string('search')->trim()->value();

        $users = User::query()
            ->withCount('stockTransactions')
            ->when($search !== '', fn ($query) => $query->where(function ($query) use ($search): void {
                $query->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%");
            }))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Users/Index', [
            'users' => UserResource::collection($users),
            'filters' => ['search' => $search],
            'roles' => $options->fromEnum(UserRole::class),
        ]);
    }

    public function store(UserRequest $request): RedirectResponse
    {
        User::create([...$request->validated(), 'email_verified_at' => now()]);
        $this->toast('Pengguna berhasil ditambahkan.');

        return back();
    }

    public function update(UserRequest $request, User $user): RedirectResponse
    {
        $data = $request->safe()->only(['name', 'email', 'role']);

        if ($request->user()->is($user) && $data['role'] !== UserRole::Admin->value) {
            $this->toast('Anda tidak dapat menurunkan peran akun Anda sendiri.', 'error');

            return back();
        }

        if ($request->filled('password')) {
            $data['password'] = $request->validated('password');
        }

        $user->update($data);
        $this->toast('Pengguna berhasil diperbarui.');

        return back();
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ($request->user()->is($user)) {
            $this->toast('Anda tidak dapat menghapus akun Anda sendiri.', 'error');

            return back();
        }

        if ($user->stockTransactions()->exists()) {
            $this->toast('Pengguna sudah mencatat transaksi dan tidak dapat dihapus.', 'error');

            return back();
        }

        $user->delete();
        $this->toast('Pengguna berhasil dihapus.');

        return back();
    }
}
