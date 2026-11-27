<?php

namespace Tests\Feature\Http\Controllers;

use App\Models\User;
use App\Services\AppUpdater;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Mockery\MockInterface;
use Tests\TestCase;

class UpdateControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login(): void
    {
        $this->get(route('updates.index'))->assertRedirect(route('login'));
    }

    public function test_staff_cannot_access_the_update_endpoints(): void
    {
        $staff = User::factory()->create();

        $this->actingAs($staff)->get(route('updates.index'))->assertForbidden();
        $this->actingAs($staff)->getJson(route('updates.check'))->assertForbidden();
        $this->actingAs($staff)->getJson(route('updates.status'))->assertForbidden();
        $this->actingAs($staff)->post(route('updates.store'))->assertForbidden();
    }

    public function test_admin_sees_the_update_page(): void
    {
        $this->mock(AppUpdater::class, function (MockInterface $mock): void {
            $mock->shouldReceive('currentVersion')->andReturn(['hash' => 'abc123456', 'short_hash' => 'abc1234', 'subject' => 'Initial', 'date' => '2026-11-28T10:00:00+07:00', 'branch' => 'main']);
            $mock->shouldReceive('requirements')->andReturn([['key' => 'git', 'label' => 'Git terpasang', 'ok' => true, 'detail' => '/usr/bin/git']]);
            $mock->shouldReceive('status')->andReturn(['state' => 'idle', 'steps' => []]);
        });

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('updates.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Updates/Index')
                ->where('version.short_hash', 'abc1234')
                ->has('requirements', 1)
                ->where('status.state', 'idle'));
    }

    public function test_check_returns_pending_commits(): void
    {
        $this->mock(AppUpdater::class, function (MockInterface $mock): void {
            $mock->shouldReceive('checkForUpdates')->once()->andReturn(['branch' => 'main', 'behind' => 1, 'commits' => [['hash' => 'def5678', 'subject' => 'Fix', 'author' => 'amon', 'date' => '2026-11-28T11:00:00+07:00']]]);
        });

        $this->actingAs(User::factory()->admin()->create())
            ->getJson(route('updates.check'))
            ->assertOk()
            ->assertJsonPath('behind', 1)
            ->assertJsonPath('commits.0.hash', 'def5678');
    }

    public function test_check_reports_a_readable_error_when_git_fails(): void
    {
        $this->mock(AppUpdater::class, function (MockInterface $mock): void {
            $mock->shouldReceive('checkForUpdates')->andThrow(new \RuntimeException('Gagal mengambil data dari remote'));
        });

        $this->actingAs(User::factory()->admin()->create())
            ->getJson(route('updates.check'))
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Gagal mengambil data dari remote');
    }

    public function test_admin_can_start_an_update(): void
    {
        $this->mock(AppUpdater::class, function (MockInterface $mock): void {
            $mock->shouldReceive('isReady')->andReturnTrue();
            $mock->shouldReceive('reserve')->once()->with(true)->andReturnTrue();
            $mock->shouldReceive('launch')->once()->with(true);
        });

        $this->actingAs(User::factory()->admin()->create())
            ->post(route('updates.store'), ['skip_backup' => true])
            ->assertRedirect();
    }

    public function test_update_is_not_started_when_requirements_are_missing(): void
    {
        $this->mock(AppUpdater::class, function (MockInterface $mock): void {
            $mock->shouldReceive('isReady')->andReturnFalse();
            $mock->shouldNotReceive('reserve');
            $mock->shouldNotReceive('launch');
        });

        $this->actingAs(User::factory()->admin()->create())->post(route('updates.store'))->assertRedirect();
    }

    public function test_update_is_not_started_twice(): void
    {
        $this->mock(AppUpdater::class, function (MockInterface $mock): void {
            $mock->shouldReceive('isReady')->andReturnTrue();
            $mock->shouldReceive('reserve')->once()->andReturnFalse();
            $mock->shouldNotReceive('launch');
        });

        $this->actingAs(User::factory()->admin()->create())->post(route('updates.store'))->assertRedirect();
    }
}
