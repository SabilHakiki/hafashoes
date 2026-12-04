<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;

class InvoiceController extends Controller
{
    use AuthorizesRequests;

    public function download(Request $request, Order $order)
    {
        $this->authorize('view', $order);

        $order->load(['items.product', 'user', 'courier']);

        $pdf = Pdf::loadView('invoices.order', [
            'order' => $order,
        ])->setPaper('a4');

        return $pdf->download('Invoice-' . $order->order_number . '.pdf');
    }
}
