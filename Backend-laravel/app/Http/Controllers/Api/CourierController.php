<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderNotifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CourierController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $tab = $request->query('tab', 'active');
        $query = Order::query()->with(['user', 'items.product', 'courier']);

        if ($user->isAdmin()) {
            if ($tab === 'available') {
                $query->whereNull('courier_id')->where('status', Order::STATUS_PROCESSING);
            } elseif ($tab === 'history') {
                $query->whereIn('status', [Order::STATUS_COMPLETED, Order::STATUS_FAILED]);
            } else {
                $query->whereIn('status', [Order::STATUS_PROCESSING, Order::STATUS_SHIPPING]);
            }
        } elseif ($tab === 'available') {
            $query->whereNull('courier_id')->where('status', Order::STATUS_PROCESSING);
        } elseif ($tab === 'history') {
            $query->where('courier_id', $user->id)
                ->whereIn('status', [Order::STATUS_COMPLETED, Order::STATUS_FAILED]);
        } else {
            $query->where('courier_id', $user->id)
                ->whereIn('status', [Order::STATUS_PROCESSING, Order::STATUS_SHIPPING]);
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

    public function show(Request $request, Order $order)
    {
        $user = $request->user();

        if (! $user->isAdmin()) {
            $isAvailable = $order->courier_id === null
                && $order->status === Order::STATUS_PROCESSING;
            $isMine = $order->courier_id === $user->id;

            abort_unless($isAvailable || $isMine, 403, 'Pesanan ini bukan tugas Anda.');
        }

        return new OrderResource($order->load(['user', 'items.product', 'courier']));
    }

    public function take(Request $request, Order $order)
    {
        $user = $request->user();

        abort_unless($user->isKurir(), 403, 'Hanya kurir yang boleh mengambil pesanan.');

        $order = DB::transaction(function () use ($order, $user) {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($locked->courier_id !== null && $locked->courier_id !== $user->id) {
                abort(422, 'Pesanan ini sudah diambil kurir lain.');
            }

            if ($locked->status !== Order::STATUS_PROCESSING) {
                abort(422, 'Pesanan belum siap diambil atau sudah diproses.');
            }

            $locked->update([
                'courier_id' => $user->id,
                'status' => Order::STATUS_SHIPPING,
                'shipped_at' => $locked->shipped_at ?? now(),
            ]);

            return $locked;
        });

        OrderNotifier::customer(
            $order,
            'Pesanan ' . $order->order_number . ' sedang dikirim oleh ' . $user->name . '.',
            'order',
        );

        return new OrderResource($order->load(['user', 'items.product', 'courier']));
    }

    public function updateStatus(Request $request, Order $order)
    {
        $user = $request->user();

        if (! $user->isAdmin()) {
            abort_unless($order->courier_id === $user->id, 403, 'Pesanan ini bukan tugas Anda.');
        }

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:Sedang Dikirim,Selesai,Gagal'],
            'tracking_number' => ['nullable', 'string', 'max:50'],
        ]);

        if (
            $validated['status'] === Order::STATUS_COMPLETED
            && $order->payment_method === 'Transfer'
            && $order->payment_status !== Order::PAYMENT_PAID
        ) {
            return response()->json([
                'message' => 'Pembayaran transfer belum diverifikasi admin.',
            ], 422);
        }

        $data = [
            'status' => $validated['status'],
            'tracking_number' => $validated['tracking_number'] ?? $order->tracking_number,
        ];

        if ($validated['status'] === Order::STATUS_SHIPPING) {
            $data['shipped_at'] = $order->shipped_at ?? now();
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
}
