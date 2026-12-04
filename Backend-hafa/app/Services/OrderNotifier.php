<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use App\Notifications\OrderEventNotification;

class OrderNotifier
{
    public static function customer(Order $order, string $message, string $type = 'order'): void
    {
        $order->user?->notify(new OrderEventNotification(
            $order->id,
            $message,
            '/orders/' . $order->id,
            $type,
        ));
    }

    public static function admins(Order $order, string $message, string $type = 'order'): void
    {
        User::query()
            ->where('role', 'admin')
            ->get()
            ->each(fn (User $admin) => $admin->notify(new OrderEventNotification(
                $order->id,
                $message,
                '/admin/orders/' . $order->id,
                $type,
            )));
    }

    public static function courier(Order $order, string $message, string $type = 'order'): void
    {
        $order->courier?->notify(new OrderEventNotification(
            $order->id,
            $message,
            '/courier/orders',
            $type,
        ));
    }
}
