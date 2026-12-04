<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderNotifier;
use Illuminate\Http\Request;

class AdminOrderController extends Controller
{
    public function index(Request $request)
    {
        $query = Order::query()->with(['user', 'items', 'courier']);

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($paymentStatus = $request->query('payment_status')) {
            $query->where('payment_status', $paymentStatus);
        }

        if ($search = trim((string) $request->query('search'))) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%");
            });
        }

        $orders = $query
            ->latest('ordered_at')
            ->paginate(min(max($request->integer('per_page', 10), 1), 50))
            ->withQueryString();

        return OrderResource::collection($orders);
    }

    public function show(Order $order)
    {
        return new OrderResource($order->load(['user', 'items.product', 'courier']));
    }

    public function updateStatus(Request $request, Order $order)
    {
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:' . implode(',', Order::STATUSES)],
            'tracking_number' => ['nullable', 'string', 'max:50'],
        ]);

        $data = [
            'status' => $validated['status'],
            'tracking_number' => $validated['tracking_number'] ?? $order->tracking_number,
        ];

        if ($validated['status'] === Order::STATUS_SHIPPING && ! $order->shipped_at) {
            $data['shipped_at'] = now();
        }

        if ($validated['status'] === Order::STATUS_COMPLETED) {
            $data['payment_status'] = Order::PAYMENT_PAID;
            $data['paid_at'] = $order->paid_at ?? now();
        }

        if ($validated['status'] === Order::STATUS_FAILED) {
            $data['payment_status'] = Order::PAYMENT_FAILED;
            $data['paid_at'] = null;
        }

        $order->update($data);

        OrderNotifier::customer(
            $order,
            'Status pesanan ' . $order->order_number . ' diperbarui menjadi ' . $order->status . '.',
            'order',
        );

        return new OrderResource($order->fresh()->load(['user', 'items.product', 'courier']));
    }

    public function updatePayment(Request $request, Order $order)
    {
        $validated = $request->validate([
            'payment_status' => ['required', 'string', 'in:paid,pending,failed'],
        ]);

        $order->update([
            'payment_status' => $validated['payment_status'],
            'paid_at' => $validated['payment_status'] === Order::PAYMENT_PAID
                ? ($order->paid_at ?? now())
                : null,
        ]);

        OrderNotifier::customer(
            $order,
            'Status pembayaran pesanan ' . $order->order_number . ' diperbarui menjadi ' . $order->payment_status . '.',
            'payment',
        );

        return new OrderResource($order->fresh()->load(['user', 'items.product', 'courier']));
    }
}
