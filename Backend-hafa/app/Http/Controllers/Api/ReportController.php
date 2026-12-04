<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $validated = $request->validate([
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);

        $start = isset($validated['start_date'])
            ? Carbon::parse($validated['start_date'])->startOfDay()
            : now()->startOfMonth();
        $end = isset($validated['end_date'])
            ? Carbon::parse($validated['end_date'])->endOfDay()
            : now()->endOfDay();

        $orders = Order::query()->whereBetween('ordered_at', [$start, $end]);
        $completed = (clone $orders)->where('status', Order::STATUS_COMPLETED);

        $totalOrders = (clone $orders)->count();
        $completedOrders = (clone $completed)->count();
        $revenue = (float) (clone $completed)->sum('grand_total');

        $summary = [
            'total_orders' => $totalOrders,
            'completed_orders' => $completedOrders,
            'pending_orders' => (clone $orders)->where('status', Order::STATUS_PENDING)->count(),
            'processing_orders' => (clone $orders)->where('status', Order::STATUS_PROCESSING)->count(),
            'shipping_orders' => (clone $orders)->where('status', Order::STATUS_SHIPPING)->count(),
            'failed_orders' => (clone $orders)->where('status', Order::STATUS_FAILED)->count(),
            'revenue' => $revenue,
            'total_items' => (int) DB::table('order_items')
                ->join('orders', 'orders.id', '=', 'order_items.order_id')
                ->whereBetween('orders.ordered_at', [$start, $end])
                ->where('orders.status', Order::STATUS_COMPLETED)
                ->sum('order_items.quantity'),
            'average_order_value' => $completedOrders > 0 ? $revenue / $completedOrders : 0,
        ];

        $dailyCounts = (clone $orders)
            ->selectRaw('date(ordered_at) as date, count(*) as total_orders')
            ->groupBy('date')
            ->pluck('total_orders', 'date');

        $dailyRevenue = (clone $completed)
            ->selectRaw('date(ordered_at) as date, sum(grand_total) as revenue')
            ->groupBy('date')
            ->pluck('revenue', 'date');

        $daily = $dailyCounts->keys()
            ->merge($dailyRevenue->keys())
            ->unique()
            ->sort()
            ->values()
            ->map(fn (string $date) => [
                'date' => $date,
                'orders' => (int) ($dailyCounts[$date] ?? 0),
                'revenue' => (float) ($dailyRevenue[$date] ?? 0),
            ]);

        $topProducts = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->whereBetween('orders.ordered_at', [$start, $end])
            ->where('orders.status', Order::STATUS_COMPLETED)
            ->select(
                'order_items.product_name',
                DB::raw('sum(order_items.quantity) as quantity'),
                DB::raw('sum(order_items.subtotal) as revenue'),
            )
            ->groupBy('order_items.product_name')
            ->orderByDesc('quantity')
            ->limit(10)
            ->get()
            ->map(fn ($row) => [
                'product_name' => $row->product_name,
                'quantity' => (int) $row->quantity,
                'revenue' => (float) $row->revenue,
            ]);

        $statusBreakdown = (clone $orders)
            ->select('status', DB::raw('count(*) as total'))
            ->groupBy('status')
            ->get()
            ->map(fn ($row) => [
                'status' => $row->status,
                'total' => (int) $row->total,
            ]);

        return response()->json([
            'period' => [
                'start_date' => $start->toDateString(),
                'end_date' => $end->toDateString(),
            ],
            'summary' => $summary,
            'daily' => $daily,
            'top_products' => $topProducts,
            'status_breakdown' => $statusBreakdown,
        ]);
    }
}
