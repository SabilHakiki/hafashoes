<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'customer_name' => $this->customer_name,
            'total_price' => (float) $this->total_price,
            'shipping_cost' => (float) $this->shipping_cost,
            'grand_total' => (float) $this->grand_total,
            'status' => $this->status,
            'shipping_address' => $this->shipping_address,
            'destination_city_id' => $this->destination_city_id,
            'destination_city' => $this->destination_city,
            'destination_province' => $this->destination_province,
            'courier' => $this->courier,
            'service' => $this->service,
            'shipping_etd' => $this->shipping_etd,
            'tracking_number' => $this->tracking_number,
            'payment_method' => $this->payment_method,
            'payment_status' => $this->payment_status,
            'payment_proof' => $this->payment_proof,
            'payment_proof_url' => $this->payment_proof_url,
            'paid_at' => $this->paid_at,
            'midtrans_transaction_status' => $this->midtrans_transaction_status,
            'invoice_url' => url('/api/orders/' . $this->id . '/invoice'),
            'courier_id' => $this->courier_id,
            // Kolom `courier` berisi nama ekspedisi (string), sedangkan relasi
            // `courier()` menunjuk akun kurir. Ambil lewat getRelation() agar
            // tidak tertukar dengan atribut kolom.
            'courier_user' => $this->whenLoaded(
                'courier',
                fn () => $this->getRelation('courier')
                    ? new UserResource($this->getRelation('courier'))
                    : null,
            ),
            'ordered_at' => $this->ordered_at,
            'shipped_at' => $this->shipped_at,
            'created_at' => $this->created_at,
            'user' => $this->whenLoaded('user', fn () => new UserResource($this->user)),
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
        ];
    }
}
