<?php

namespace Tests\Feature\Http\Controllers\Auth;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class LoginControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/')->assertRedirect(route('login'));
    }

    public function test_login_page_offers_demo_admin_credentials_outside_production(): void
    {
        $this->get(route('login'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Auth/Login')
                ->where('demoCredentials', ['email' => 'cimet@mampir.my.id', 'password' => 'gantengmax']));
    }

    public function test_login_page_hides_demo_credentials_in_production(): void
    {
        $this->app['env'] = 'production';

        $this->get(route('login'))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('demoCredentials', null));
    }

    public function test_seeded_admin_can_log_in_with_default_credentials(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->post(route('login.store'), ['email' => 'cimet@mampir.my.id', 'password' => 'gantengmax'])
            ->assertRedirect(route('dashboard'));

        $this->assertAuthenticatedAs(User::query()->where('email', 'cimet@mampir.my.id')->sole());
    }

    public function test_wrong_password_is_rejected(): void
    {
        $user = User::factory()->create();

        $this->from(route('login'))
            ->post(route('login.store'), ['email' => $user->email, 'password' => 'wrong-password'])
            ->assertRedirect(route('login'))
            ->assertSessionHasErrors(['email' => 'Email atau kata sandi tidak sesuai.']);

        $this->assertGuest();
    }

    public function test_logout_ends_the_session(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('logout'))
            ->assertRedirect(route('login'));

        $this->assertGuest();
    }
}
