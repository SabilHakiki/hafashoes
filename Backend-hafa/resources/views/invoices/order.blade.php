<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Invoice {{ $order->order_number }}</title>
    <style>
        * { box-sizing: border-box; }
        body { font-family: DejaVu Sans, Arial, sans-serif; color: #0f172a; font-size: 12px; margin: 0; }
        .header { border-bottom: 3px solid #0f172a; padding-bottom: 16px; margin-bottom: 20px; }
        .brand { font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
        .muted { color: #64748b; }
        .row { width: 100%; }
        .row td { vertical-align: top; }
        table.items { width: 100%; border-collapse: collapse; margin-top: 16px; }
        table.items th { background: #0f172a; color: #ffffff; text-align: left; padding: 9px 10px; font-size: 11px; }
        table.items td { border-bottom: 1px solid #e2e8f0; padding: 9px 10px; }
        .text-right { text-align: right; }
        .summary { width: 280px; margin-left: auto; margin-top: 16px; }
        .summary td { padding: 5px 0; }
        .summary tr.total td { border-top: 2px solid #0f172a; padding-top: 9px; font-size: 14px; font-weight: 800; }
        .badge { display: inline-block; border: 1px solid #cbd5e1; border-radius: 999px; padding: 3px 10px; font-size: 10px; font-weight: 700; }
        .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
        .footer { margin-top: 28px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 10px; color: #64748b; }
    </style>
</head>
<body>
    @php
        $paymentLabels = [
            'pending' => 'Belum dibayar',
            'waiting_confirmation' => 'Menunggu verifikasi',
            'paid' => 'Lunas',
            'failed' => 'Gagal',
        ];
        $courierLabels = [
            'toko' => 'Pengiriman Toko',
            'pos' => 'POS Indonesia',
            'jne' => 'JNE',
        ];
    @endphp
    <div class="header">
        <table class="row">
            <tr>
                <td>
                    <div class="brand">HafaShoes</div>
                    <div class="muted">Toko Sepatu Lokal</div>
                </td>
                <td class="text-right">
                    <div style="font-size: 18px; font-weight: 800;">INVOICE</div>
                    <div class="muted">{{ $order->order_number }}</div>
                    <div class="muted">{{ optional($order->ordered_at ?? $order->created_at)->format('d M Y H:i') }}</div>
                </td>
            </tr>
        </table>
    </div>

    <table class="row">
        <tr>
            <td style="width: 55%; padding-right: 16px;">
                <div class="box">
                    <div style="font-weight: 800; margin-bottom: 6px;">Ditagihkan kepada</div>
                    <div>{{ $order->customer_name }}</div>
                    <div class="muted">{{ $order->user?->email }}</div>
                    <div class="muted">{{ $order->user?->phone ?: '-' }}</div>
                    <div class="muted" style="margin-top: 6px;">{{ $order->shipping_address }}</div>
                </div>
            </td>
            <td style="width: 45%;">
                <div class="box">
                    <div style="font-weight: 800; margin-bottom: 6px;">Status</div>
                    <div style="margin-bottom: 4px;">Pesanan: <span class="badge">{{ $order->status }}</span></div>
                    <div>Pembayaran: <span class="badge">{{ $paymentLabels[$order->payment_status] ?? $order->payment_status }}</span></div>
                    <div class="muted" style="margin-top: 6px;">Metode: {{ $order->payment_method }}</div>
                    <div class="muted">{{ $courierLabels[$order->courier] ?? $order->courier }} / {{ $order->service ?: '-' }}</div>
                    @if ($order->tracking_number)
                        <div class="muted">Resi: {{ $order->tracking_number }}</div>
                    @endif
                </div>
            </td>
        </tr>
    </table>

    <table class="items">
        <thead>
            <tr>
                <th>Produk</th>
                <th class="text-right" style="width: 90px;">Harga</th>
                <th class="text-right" style="width: 60px;">Qty</th>
                <th class="text-right" style="width: 110px;">Subtotal</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($order->items as $item)
                <tr>
                    <td>{{ $item->product_name }}</td>
                    <td class="text-right">Rp {{ number_format((float) $item->price, 0, ',', '.') }}</td>
                    <td class="text-right">{{ $item->quantity }}</td>
                    <td class="text-right">Rp {{ number_format((float) $item->subtotal, 0, ',', '.') }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="summary">
        <tr>
            <td class="muted">Subtotal</td>
            <td class="text-right">Rp {{ number_format((float) $order->total_price, 0, ',', '.') }}</td>
        </tr>
        <tr>
            <td class="muted">Ongkir</td>
            <td class="text-right">Rp {{ number_format((float) $order->shipping_cost, 0, ',', '.') }}</td>
        </tr>
        <tr class="total">
            <td>Grand total</td>
            <td class="text-right">Rp {{ number_format((float) $order->grand_total, 0, ',', '.') }}</td>
        </tr>
    </table>

    <div class="footer">
        Invoice ini dibuat otomatis oleh sistem HafaShoes. Terima kasih telah berbelanja.
    </div>
</body>
</html>
