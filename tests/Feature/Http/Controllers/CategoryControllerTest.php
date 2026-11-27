<?php

namespace Tests\Feature\Http\Controllers;

use App\Models\Category;
use App\Models\Contraceptive;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_can_create_category(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('categories.store'), ['name' => 'Implan/Susuk', 'description' => 'AKBK'])
            ->assertRedirect();

        $this->assertDatabaseHas('categories', ['name' => 'Implan/Susuk']);
    }

    public function test_duplicate_category_name_is_rejected(): void
    {
        Category::factory()->create(['name' => 'Kondom']);

        $this->actingAs(User::factory()->create())
            ->post(route('categories.store'), ['name' => 'Kondom'])
            ->assertSessionHasErrors('name');
    }

    public function test_staff_cannot_delete_category(): void
    {
        $category = Category::factory()->create();

        $this->actingAs(User::factory()->create())
            ->delete(route('categories.destroy', $category))
            ->assertForbidden();

        $this->assertModelExists($category);
    }

    public function test_admin_cannot_delete_category_that_still_has_items(): void
    {
        $category = Category::factory()->create();
        Contraceptive::factory()->for($category)->create();

        $this->actingAs(User::factory()->admin()->create())
            ->delete(route('categories.destroy', $category))
            ->assertRedirect();

        $this->assertModelExists($category);
    }

    public function test_admin_can_delete_unused_category(): void
    {
        $category = Category::factory()->create();

        $this->actingAs(User::factory()->admin()->create())
            ->delete(route('categories.destroy', $category))
            ->assertRedirect();

        $this->assertModelMissing($category);
    }
}
