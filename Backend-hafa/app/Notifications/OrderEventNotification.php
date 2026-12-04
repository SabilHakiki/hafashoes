<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class OrderEventNotification extends Notification
{
    use Queueable;

    public function __construct(
        public int $orderId,
        public string $message,
        public string $url,
        public string $type = 'order',
    ) {
    }

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'order_id' => $this->orderId,
            'message' => $this->message,
            'url' => $this->url,
            'type' => $this->type,
        ];
    }
}
