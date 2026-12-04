<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\ShippingService;
use Illuminate\Http\Request;

class ShippingController extends Controller
{
    public function cities(Request $request, ShippingService $shipping)
    {
        return response()->json([
            'data' => $shipping->cities((string) $request->query('search', '')),
            'mock' => ! $shipping->isConfigured(),
        ]);
    }

    public function costs(Request $request, ShippingService $shipping)
    {
        $validated = $request->validate([
            'courier' => ['required', 'string', 'in:toko,pos,jne'],
            'destination_city_id' => ['nullable', 'string', 'max:20'],
            'weight' => ['nullable', 'integer', 'min:1', 'max:100000'],
        ]);

        return response()->json([
            'data' => $shipping->costs(
                $validated['courier'],
                $validated['destination_city_id'] ?? null,
                (int) ($validated['weight'] ?? 1000),
            ),
            'mock' => ! $shipping->isConfigured(),
        ]);
    }

    public function tracking(Request $request, Order $order, ShippingService $shipping)
    {
        $user = $request->user();

        $allowed = $user->isAdmin()
            || $order->user_id === $user->id
            || ($user->isKurir() && $order->courier_id === $user->id);

        abort_unless($allowed, 403, 'Anda tidak berhak melihat pelacakan pesanan ini.');

        return response()->json([
            'data' => $shipping->track($order),
        ]);
    }
}
