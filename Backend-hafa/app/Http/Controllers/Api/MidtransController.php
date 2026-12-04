<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\MidtransService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;

class MidtransController extends Controller
{
    use AuthorizesRequests;

    public function token(Request $request, Order $order, MidtransService $midtrans)
    {
        $this->authorize('view', $order);

        if ($order->payment_method !== 'Midtrans') {
            return response()->json([
                'message' => 'Pesanan ini bukan pembayaran Midtrans.',
            ], 422);
        }

        if ($order->payment_status === Order::PAYMENT_PAID) {
            return response()->json([
                'message' => 'Pembayaran pesanan ini sudah lunas.',
            ], 422);
        }

        if ($midtrans->isMockMode()) {
            $order->update([
                'midtrans_order_id' => $order->midtrans_order_id
                    ?: 'MOCK-' . $order->order_number,
                'midtrans_transaction_status' => 'pending',
            ]);

            return response()->json([
                'data' => [
                    'mock' => true,
                    'token' => null,
                    'client_key' => null,
                    'message' => 'Midtrans belum dikonfigurasi. Gunakan simulasi pembayaran untuk demo.',
                ],
            ]);
        }

        if (! $midtrans->isConfigured()) {
            return response()->json([
                'message' => 'Midtrans belum dikonfigurasi. Isi MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY di .env.',
            ], 422);
        }

        $data = $midtrans->createSnapTransaction($order);

        return response()->json(['data' => array_merge($data, ['mock' => false])]);
    }

    public function simulate(Request $request, Order $order, MidtransService $midtrans)
    {
        abort_unless($midtrans->isMockMode(), 404);
        $this->authorize('view', $order);

        $validated = $request->validate([
            'result' => ['required', 'string', 'in:success,pending,failure'],
        ]);

        if ($order->payment_method !== 'Midtrans') {
            return response()->json([
                'message' => 'Pesanan ini bukan pembayaran Midtrans.',
            ], 422);
        }

        $data = ['midtrans_transaction_status' => $validated['result']];

        if ($validated['result'] === 'success') {
            $data['payment_status'] = Order::PAYMENT_PAID;
            $data['paid_at'] = $order->paid_at ?? now();
        } elseif ($validated['result'] === 'failure') {
            $data['payment_status'] = Order::PAYMENT_FAILED;
            $data['paid_at'] = null;
        } else {
            $data['payment_status'] = Order::PAYMENT_WAITING;
        }

        $order->update($data);

        \App\Services\OrderNotifier::customer(
            $order,
            'Status pembayaran Midtrans: ' . $validated['result'] . '.',
            'payment',
        );

        return new OrderResource($order->fresh()->load(['items.product', 'user', 'courier']));
    }

    public function notification(Request $request, MidtransService $midtrans)
    {
        try {
            $order = $midtrans->handleNotification($request->all());
        } catch (\Throwable $exception) {
            return response()->json(['message' => $exception->getMessage()], 403);
        }

        if (! $order) {
            return response()->json(['message' => 'Pesanan tidak ditemukan.'], 404);
        }

        \App\Services\OrderNotifier::customer(
            $order,
            'Pembayaran Midtrans diperbarui: ' . ($order->midtrans_transaction_status ?? '-') . '.',
            'payment',
        );

        return response()->json(['message' => 'OK']);
    }
}
