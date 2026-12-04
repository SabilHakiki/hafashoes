<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Http\Resources\ProductResource;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;

class DashboardController extends Controller
{
    public function index()
    {
        return response()->json([
            'products_count' => Product::count(),
            'active_products_count' => Product::where('is_active', true)->count(),
            'categories_count' => Category::count(),
            'orders_count' => Order::count(),
            'pending_orders_count' => Order::where('status', Order::STATUS_PENDING)->count(),
            'users_count' => User::where('role', 'user')->count(),
            'revenue' => (float) Order::where('status', Order::STATUS_COMPLETED)->sum('grand_total'),
            'recent_orders' => OrderResource::collection(
                Order::with(['user', 'items'])->latest('ordered_at')->take(5)->get()
            )->resolve(),
            'low_stock_products' => ProductResource::collection(
                Product::where('stock', '<=', 5)->orderBy('stock')->take(5)->get()
            )->resolve(),
        ]);
    }
}
