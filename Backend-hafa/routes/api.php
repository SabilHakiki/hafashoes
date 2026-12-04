<?php

use App\Http\Controllers\Api\AdminOrderController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CourierController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\MidtransController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\PublicProductController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ShippingController;
use App\Http\Controllers\Api\UserController;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);

// Callback Midtrans (tanpa auth, diverifikasi lewat signature key).
Route::post('/midtrans/notification', [MidtransController::class, 'notification'])
    ->middleware('throttle:60,1');

Route::prefix('public')->middleware('throttle:60,1')->group(function () {
    Route::get('/products', [PublicProductController::class, 'index'])->name('public.products.index');
    Route::get('/products/{product:slug}', [PublicProductController::class, 'show'])->name('public.products.show');
    Route::get('/categories', [PublicProductController::class, 'categories'])->name('public.categories.index');
});

Route::middleware('throttle:60,1')->group(function () {
    Route::get('/shipping/cities', [ShippingController::class, 'cities']);
    Route::get('/shipping/costs', [ShippingController::class, 'costs']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', fn (Request $request) => (new UserResource($request->user()))->resolve());
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/profile', [ProfileController::class, 'update']);

    Route::get('/cart', [CartController::class, 'index']);
    Route::post('/cart', [CartController::class, 'store']);
    Route::put('/cart/{cart}', [CartController::class, 'update']);
    Route::delete('/cart/{cart}', [CartController::class, 'destroy']);
    Route::delete('/cart', [CartController::class, 'clear']);

    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{order}', [OrderController::class, 'show']);
    Route::get('/orders/{order}/invoice', [InvoiceController::class, 'download'])->name('orders.invoice');
    Route::get('/orders/{order}/tracking', [OrderController::class, 'tracking']);
    Route::post('/orders/{order}/payment-proof', [OrderController::class, 'uploadPaymentProof']);
    Route::post('/orders/{order}/midtrans/token', [MidtransController::class, 'token']);
    Route::post('/orders/{order}/midtrans/simulate', [MidtransController::class, 'simulate']);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead']);

    Route::middleware('kurir')->group(function () {
        Route::get('/courier/orders', [CourierController::class, 'index']);
        Route::get('/courier/orders/{order}', [CourierController::class, 'show']);
        Route::post('/courier/orders/{order}/take', [CourierController::class, 'take']);
        Route::put('/courier/orders/{order}/status', [CourierController::class, 'updateStatus']);
    });

    Route::middleware('admin')->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index']);
        Route::get('/admin/reports', [ReportController::class, 'index']);

        Route::get('/admin/products', [ProductController::class, 'index']);
        Route::post('/admin/products', [ProductController::class, 'store']);
        Route::get('/admin/products/{product}', [ProductController::class, 'show']);
        Route::put('/admin/products/{product}', [ProductController::class, 'update']);
        Route::delete('/admin/products/{product}', [ProductController::class, 'destroy']);

        Route::get('/admin/categories', [CategoryController::class, 'index']);
        Route::post('/admin/categories', [CategoryController::class, 'store']);
        Route::put('/admin/categories/{category}', [CategoryController::class, 'update']);
        Route::delete('/admin/categories/{category}', [CategoryController::class, 'destroy']);

        Route::get('/admin/orders', [AdminOrderController::class, 'index']);
        Route::get('/admin/orders/{order}', [AdminOrderController::class, 'show']);
        Route::put('/admin/orders/{order}/status', [AdminOrderController::class, 'updateStatus']);
        Route::put('/admin/orders/{order}/payment', [AdminOrderController::class, 'updatePayment']);

        Route::get('/admin/users', [UserController::class, 'index']);
        Route::post('/admin/users', [UserController::class, 'store']);
        Route::put('/admin/users/{user}', [UserController::class, 'update']);
        Route::delete('/admin/users/{user}', [UserController::class, 'destroy']);
    });
});
