<?php

namespace App\Http\Controllers;

use App\Http\Requests\CategoryRequest;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->value();

        $categories = Category::query()
            ->withCount('contraceptives')
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Categories/Index', [
            'categories' => CategoryResource::collection($categories),
            'filters' => ['search' => $search],
        ]);
    }

    public function store(CategoryRequest $request): RedirectResponse
    {
        Category::create($request->validated());
        $this->toast('Kategori berhasil ditambahkan.');

        return back();
    }

    public function update(CategoryRequest $request, Category $category): RedirectResponse
    {
        $category->update($request->validated());
        $this->toast('Kategori berhasil diperbarui.');

        return back();
    }

    public function destroy(Category $category): RedirectResponse
    {
        if ($category->contraceptives()->exists()) {
            $this->toast('Kategori masih memiliki data ALOKON dan tidak dapat dihapus.', 'error');

            return back();
        }

        $category->delete();
        $this->toast('Kategori berhasil dihapus.');

        return back();
    }
}
