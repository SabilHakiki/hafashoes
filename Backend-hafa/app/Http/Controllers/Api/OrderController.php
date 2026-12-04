<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\Product;
use App\Services\OrderNotifier;
use App\Services\ShippingService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    use AuthorizesRequests;

    public function index(Request $request)
    {
        $orders = $request->user()
            ->orders()
            ->with(['items.product'])
            ->latest('ordered_at')
            ->paginate(min(max($request->integer('per_page', 10), 1), 50));

        return OrderResource::collection($orders);
    }

    public function store(Request $request, ShippingService $shipping)
    {
        $validated = $request->validate([
            'shipping_address' => ['required', 'string', 'max:1000'],
            'courier' => ['required', 'string', 'in:toko,pos,jne'],
            'service' => ['nullable', 'string', 'max:50'],
            'payment_method' => ['required', 'string', 'in:COD,Transfer,Midtrans'],
            'destination_city_id' => ['nullable', 'string', 'max:20'],
            'destination_city' => ['nullable', 'string', 'max:100'],
            'destination_province' => ['nullable', 'string', 'max:100'],
        ]);

        $carts = $request->user()
            ->carts()
            ->with('product')
            ->get();

        if ($carts->isEmpty()) {
            return response()->json(['message' => 'Keranjang masih kosong.'], 422);
        }

        $weight = max(1000, (int) $carts->sum('quantity') * 1000);
        $shippingOption = $shipping->resolveCost(
            $validated['courier'],
            $validated['destination_city_id'] ?? null,
            $weight,
            $validated['service'] ?? null,
        );

        $order = DB::transaction(function () use ($request, $validated, $carts, $shippingOption) {
            $products = Product::whereIn('id', $carts->pluck('product_id'))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $total = 0;
            $items = [];

            foreach ($carts as $cart) {
                $product = $products->get($cart->product_id);

                if (! $product || ! $product->is_active) {
                    abort(422, 'Ada produk yang sudah tidak tersedia. Silakan perbarui keranjang.');
                }

                if ($cart->quantity > $product->stock) {
                    abort(422, "Stok {$product->name} tidak mencukupi.");
                }

                $subtotal = (float) $product->price * (int) $cart->quantity;
                $total += $subtotal;

                $items[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'price' => $product->price,
                    'quantity' => $cart->quantity,
                    'subtotal' => $subtotal,
                ];
            }

            $order = Order::create([
                'user_id' => $request->user()->id,
                'order_number' => 'ORD-' . now()->format('ymdHis') . strtoupper(Str::random(3)),
                'customer_name' => $request->user()->name,
                'total_price' => $total,
                'shipping_cost' => $shippingOption['cost'],
                'grand_total' => $total + $shippingOption['cost'],
                'status' => Order::STATUS_PENDING,
                'shipping_address' => $validated['shipping_address'],
                'destination_city_id' => $validated['destination_city_id'] ?? null,
                'destination_city' => $validated['destination_city'] ?? null,
                'destination_province' => $validated['destination_province'] ?? null,
                'courier' => $validated['courier'],
                'service' => $shippingOption['service'] ?? ($validated['service'] ?? null),
                'shipping_etd' => $shippingOption['etd'] ?? null,
                'payment_method' => $validated['payment_method'],
                'payment_status' => 'pending',
                'ordered_at' => now(),
            ]);

            $order->items()->createMany($items);

            foreach ($carts as $cart) {
                $cart->product->decrement('stock', $cart->quantity);
            }

            $request->user()->carts()->delete();

            return $order;
        });

        OrderNotifier::admins(
            $order,
            'Pesanan baru ' . $order->order_number . ' dari ' . $order->customer_name . '.',
            'order',
        );

        return (new OrderResource($order->load(['items.product', 'user', 'courier'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Order $order)
    {
        $this->authorize('view', $order);

        return new OrderResource($order->load(['items.product', 'user', 'courier']));
    }

    public function uploadPaymentProof(Request $request, Order $order)
    {
        $this->authorize('view', $order);

        if ($order->payment_method !== 'Transfer') {
            return response()->json([
                'message' => 'Bukti pembayaran hanya diperlukan untuk metode transfer.',
            ], 422);
        }

        if ($order->payment_status === Order::PAYMENT_PAID) {
            return response()->json([
                'message' => 'Pembayaran pesanan ini sudah lunas.',
            ], 422);
        }

        $request->validate([
            'proof' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ]);

        if ($order->payment_proof) {
            Storage::disk('public')->delete($order->payment_proof);
        }

        $path = $request->file('proof')->store('payment-proofs', 'public');

        $order->update([
            'payment_proof' => $path,
            'payment_status' => Order::PAYMENT_WAITING,
            'paid_at' => null,
        ]);

        OrderNotifier::admins(
            $order,
            'Bukti transfer baru untuk pesanan ' . $order->order_number . '.',
            'payment',
        );

        return new OrderResource($order->fresh()->load(['items.product', 'user', 'courier']));
    }

    public function tracking(Request $request, Order $order, ShippingService $shipping)
    {
        $this->authorize('view', $order);

        return response()->json([
            'data' => $shipping->track($order),
        ]);
    }
}
