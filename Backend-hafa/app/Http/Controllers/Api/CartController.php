<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CartResource;
use App\Models\Cart;
use App\Models\Product;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function index(Request $request)
    {
        $carts = $request->user()
            ->carts()
            ->with('product.category')
            ->latest()
            ->get();

        return CartResource::collection($carts);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['sometimes', 'integer', 'min:1', 'max:999'],
        ]);

        $product = Product::where('is_active', true)->findOrFail($validated['product_id']);
        $quantity = (int) ($validated['quantity'] ?? 1);

        $cart = $request->user()->carts()
            ->where('product_id', $product->id)
            ->first();

        $newQuantity = ($cart?->quantity ?? 0) + $quantity;

        if ($newQuantity > $product->stock) {
            return response()->json([
                'message' => 'Stok produk tidak mencukupi.',
                'stock' => $product->stock,
            ], 422);
        }

        if ($cart) {
            $cart->update(['quantity' => $newQuantity]);
        } else {
            $cart = $request->user()->carts()->create([
                'product_id' => $product->id,
                'quantity' => $quantity,
            ]);
        }

        return (new CartResource($cart->load('product.category')))
            ->response()
            ->setStatusCode(201);
    }

    public function update(Request $request, Cart $cart)
    {
        abort_unless($cart->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:999'],
        ]);

        $cart->load('product');

        if (! $cart->product || ! $cart->product->is_active) {
            return response()->json(['message' => 'Produk sudah tidak tersedia.'], 422);
        }

        if ($validated['quantity'] > $cart->product->stock) {
            return response()->json([
                'message' => 'Stok produk tidak mencukupi.',
                'stock' => $cart->product->stock,
            ], 422);
        }

        $cart->update(['quantity' => $validated['quantity']]);

        return new CartResource($cart->load('product.category'));
    }

    public function destroy(Request $request, Cart $cart)
    {
        abort_unless($cart->user_id === $request->user()->id, 403);

        $cart->delete();

        return response()->json(['message' => 'Item keranjang dihapus.']);
    }

    public function clear(Request $request)
    {
        $request->user()->carts()->delete();

        return response()->json(['message' => 'Keranjang dikosongkan.']);
    }
}
