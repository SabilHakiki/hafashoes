<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CartResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $product = $this->whenLoaded('product');

        return [
            'id' => $this->id,
            'product_id' => $this->product_id,
            'name' => $product?->name,
            'slug' => $product?->slug,
            'price' => (float) ($product?->price ?? 0),
            'quantity' => (int) $this->quantity,
            'stock' => (int) ($product?->stock ?? 0),
            'subtotal' => (float) ($product?->price ?? 0) * (int) $this->quantity,
            'image_url' => $product?->image_url,
            'created_at' => $this->created_at,
        ];
    }
}
