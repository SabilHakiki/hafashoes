<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Log;
use Midtrans\Config;
use Midtrans\Snap;
use RuntimeException;

class MidtransService
{
    public function isConfigured(): bool
    {
        return filled(config('services.midtrans.server_key'));
    }

    public function isMockMode(): bool
    {
        return ! $this->isConfigured() && app()->environment('local');
    }

    public function createSnapTransaction(Order $order): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException(
                'Midtrans belum dikonfigurasi. Isi MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY di .env.'
            );
        }

        $this->configure();

        $order->loadMissing(['items', 'user']);

        $midtransOrderId = $order->midtrans_order_id
            ?: 'HAFA-' . $order->id . '-' . now()->format('ymdHis');

        $params = [
            'transaction_details' => [
                'order_id' => $midtransOrderId,
                'gross_amount' => (int) round((float) $order->grand_total),
            ],
            'customer_details' => [
                'first_name' => $order->user?->name ?? $order->customer_name,
                'email' => $order->user?->email,
                'phone' => $order->user?->phone,
                'shipping_address' => [
                    'address' => $order->shipping_address,
                    'city' => $order->destination_city,
                    'postal_code' => '',
                    'country_code' => 'IDN',
                ],
            ],
            'callbacks' => [
                'finish' => rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/')
                    . '/orders/' . $order->id,
            ],
        ];

        $transaction = Snap::createTransaction($params);

        $order->update([
            'midtrans_order_id' => $midtransOrderId,
            'midtrans_snap_token' => $transaction->token,
        ]);

        return [
            'token' => $transaction->token,
            'redirect_url' => $transaction->redirect_url ?? null,
            'client_key' => config('services.midtrans.client_key'),
            'is_production' => (bool) config('services.midtrans.is_production'),
            'midtrans_order_id' => $midtransOrderId,
        ];
    }

    public function handleNotification(array $payload): ?Order
    {
        $orderId = $payload['order_id'] ?? null;

        if (! $orderId) {
            return null;
        }

        $order = Order::where('midtrans_order_id', $orderId)->first();

        if (! $order) {
            return null;
        }

        if ($this->isConfigured()) {
            $expected = hash(
                'sha512',
                $orderId
                    . ($payload['status_code'] ?? '')
                    . ($payload['gross_amount'] ?? '')
                    . config('services.midtrans.server_key')
            );

            if (! hash_equals($expected, (string) ($payload['signature_key'] ?? ''))) {
                throw new RuntimeException('Signature Midtrans tidak valid.');
            }
        }

        $transactionStatus = (string) ($payload['transaction_status'] ?? '');
        $fraudStatus = (string) ($payload['fraud_status'] ?? 'accept');
        $data = ['midtrans_transaction_status' => $transactionStatus];

        if ($transactionStatus === 'settlement' || ($transactionStatus === 'capture' && $fraudStatus === 'accept')) {
            $data['payment_status'] = Order::PAYMENT_PAID;
            $data['paid_at'] = $order->paid_at ?? now();
        } elseif (in_array($transactionStatus, ['deny', 'cancel', 'expire', 'failure'], true)) {
            $data['payment_status'] = Order::PAYMENT_FAILED;
            $data['paid_at'] = null;
        } elseif ($transactionStatus === 'pending') {
            $data['payment_status'] = Order::PAYMENT_WAITING;
        }

        $order->update($data);

        Log::info('Midtrans notification processed', [
            'order_id' => $order->id,
            'transaction_status' => $transactionStatus,
        ]);

        return $order->fresh(['items.product', 'user', 'courier']);
    }

    private function configure(): void
    {
        Config::$serverKey = (string) config('services.midtrans.server_key');
        Config::$isProduction = (bool) config('services.midtrans.is_production');
        Config::$isSanitized = (bool) config('services.midtrans.is_sanitized');
        Config::$is3ds = (bool) config('services.midtrans.is_3ds');
    }
}
