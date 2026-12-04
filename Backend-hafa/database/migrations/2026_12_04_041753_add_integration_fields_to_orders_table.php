<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('destination_city_id', 20)->nullable()->after('shipping_address');
            $table->string('destination_city', 100)->nullable()->after('destination_city_id');
            $table->string('destination_province', 100)->nullable()->after('destination_city');
            $table->string('shipping_etd', 30)->nullable()->after('service');
            $table->string('midtrans_order_id', 64)->nullable()->unique()->after('paid_at');
            $table->text('midtrans_snap_token')->nullable()->after('midtrans_order_id');
            $table->string('midtrans_transaction_status', 50)->nullable()->after('midtrans_snap_token');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['midtrans_order_id']);
            $table->dropColumn([
                'destination_city_id',
                'destination_city',
                'destination_province',
                'shipping_etd',
                'midtrans_order_id',
                'midtrans_snap_token',
                'midtrans_transaction_status',
            ]);
        });
    }
};
