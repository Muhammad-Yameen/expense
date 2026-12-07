<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Services\PlanLimitService;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        return $request->user()->categories()->orderBy('name')->get();
    }

    public function store(Request $request, PlanLimitService $limits)
    {
        $data = $this->validated($request);
        $check = $limits->check($request->user(), 'categories');
        if (! $check['allowed']) {
            return response()->json(['message' => 'You have reached the free plan limit for categories.', 'error' => 'limit_exceeded'] + $check, 403);
        }
        return response()->json($request->user()->categories()->create($data), 201);
    }

    public function update(Request $request, Category $category)
    {
        $this->authorizeOwner($request, $category);
        $old = $category->name;
        $category->update($this->validated($request, true));
        if ($old !== $category->name) {
            // Expenses store the category by name, so keep them in step.
            $request->user()->expenses()->where('category', $old)->update(['category' => $category->name]);
        }
        return $category;
    }

    public function destroy(Request $request, Category $category)
    {
        $this->authorizeOwner($request, $category);
        $category->delete();
        return response()->noContent();
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        return $request->validate([
            'name' => [$req, 'string', 'max:100'],
            'icon' => ['sometimes', 'string', 'max:16'],
            'color' => ['sometimes', 'string', 'max:16'],
        ]);
    }
}
