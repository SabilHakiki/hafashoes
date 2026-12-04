<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ShippingService
{
    /**
     * Daftar kota cadangan agar checkout tetap bisa dipakai tanpa API key.
     *
     * @var array<int, array{id: string, label: string, city_name: string, province: string, type: string}>
     */
    private const FALLBACK_CITIES = [
        ['id' => 'bandung', 'label' => 'Bandung, Jawa Barat', 'city_name' => 'Bandung', 'province' => 'Jawa Barat', 'type' => 'Kota'],
        ['id' => 'cimahi', 'label' => 'Cimahi, Jawa Barat', 'city_name' => 'Cimahi', 'province' => 'Jawa Barat', 'type' => 'Kota'],
        ['id' => 'bogor', 'label' => 'Bogor, Jawa Barat', 'city_name' => 'Bogor', 'province' => 'Jawa Barat', 'type' => 'Kota'],
        ['id' => 'depok', 'label' => 'Depok, Jawa Barat', 'city_name' => 'Depok', 'province' => 'Jawa Barat', 'type' => 'Kota'],
        ['id' => 'bekasi', 'label' => 'Bekasi, Jawa Barat', 'city_name' => 'Bekasi', 'province' => 'Jawa Barat', 'type' => 'Kota'],
        ['id' => 'jakarta', 'label' => 'Jakarta, DKI Jakarta', 'city_name' => 'Jakarta', 'province' => 'DKI Jakarta', 'type' => 'Kota'],
        ['id' => 'tangerang', 'label' => 'Tangerang, Banten', 'city_name' => 'Tangerang', 'province' => 'Banten', 'type' => 'Kota'],
        ['id' => 'serang', 'label' => 'Serang, Banten', 'city_name' => 'Serang', 'province' => 'Banten', 'type' => 'Kota'],
        ['id' => 'semarang', 'label' => 'Semarang, Jawa Tengah', 'city_name' => 'Semarang', 'province' => 'Jawa Tengah', 'type' => 'Kota'],
        ['id' => 'solo', 'label' => 'Surakarta, Jawa Tengah', 'city_name' => 'Surakarta', 'province' => 'Jawa Tengah', 'type' => 'Kota'],
        ['id' => 'yogyakarta', 'label' => 'Yogyakarta, DI Yogyakarta', 'city_name' => 'Yogyakarta', 'province' => 'DI Yogyakarta', 'type' => 'Kota'],
        ['id' => 'surabaya', 'label' => 'Surabaya, Jawa Timur', 'city_name' => 'Surabaya', 'province' => 'Jawa Timur', 'type' => 'Kota'],
        ['id' => 'malang', 'label' => 'Malang, Jawa Timur', 'city_name' => 'Malang', 'province' => 'Jawa Timur', 'type' => 'Kota'],
        ['id' => 'denpasar', 'label' => 'Denpasar, Bali', 'city_name' => 'Denpasar', 'province' => 'Bali', 'type' => 'Kota'],
        ['id' => 'medan', 'label' => 'Medan, Sumatera Utara', 'city_name' => 'Medan', 'province' => 'Sumatera Utara', 'type' => 'Kota'],
        ['id' => 'palembang', 'label' => 'Palembang, Sumatera Selatan', 'city_name' => 'Palembang', 'province' => 'Sumatera Selatan', 'type' => 'Kota'],
        ['id' => 'padang', 'label' => 'Padang, Sumatera Barat', 'city_name' => 'Padang', 'province' => 'Sumatera Barat', 'type' => 'Kota'],
        ['id' => 'pekanbaru', 'label' => 'Pekanbaru, Riau', 'city_name' => 'Pekanbaru', 'province' => 'Riau', 'type' => 'Kota'],
        ['id' => 'banjarmasin', 'label' => 'Banjarmasin, Kalimantan Selatan', 'city_name' => 'Banjarmasin', 'province' => 'Kalimantan Selatan', 'type' => 'Kota'],
        ['id' => 'balikpapan', 'label' => 'Balikpapan, Kalimantan Timur', 'city_name' => 'Balikpapan', 'province' => 'Kalimantan Timur', 'type' => 'Kota'],
        ['id' => 'pontianak', 'label' => 'Pontianak, Kalimantan Barat', 'city_name' => 'Pontianak', 'province' => 'Kalimantan Barat', 'type' => 'Kota'],
        ['id' => 'makassar', 'label' => 'Makassar, Sulawesi Selatan', 'city_name' => 'Makassar', 'province' => 'Sulawesi Selatan', 'type' => 'Kota'],
        ['id' => 'manado', 'label' => 'Manado, Sulawesi Utara', 'city_name' => 'Manado', 'province' => 'Sulawesi Utara', 'type' => 'Kota'],
        ['id' => 'jayapura', 'label' => 'Jayapura, Papua', 'city_name' => 'Jayapura', 'province' => 'Papua', 'type' => 'Kota'],
    ];

    private const FALLBACK_COSTS = [
        'toko' => [
            ['code' => 'TOKO', 'name' => 'Pengiriman Toko', 'cost' => 0, 'etd' => '1 hari'],
        ],
        'pos' => [
            ['code' => 'POS-REG', 'name' => 'Pos Reguler', 'cost' => 7000, 'etd' => '2-4 hari'],
            ['code' => 'POS-NEXTDAY', 'name' => 'Pos Next Day', 'cost' => 15000, 'etd' => '1 hari'],
        ],
        'jne' => [
            ['code' => 'JNE-CTC', 'name' => 'JNE CTC', 'cost' => 12000, 'etd' => '2-3 hari'],
            ['code' => 'JNE-OKE', 'name' => 'JNE OKE', 'cost' => 9000, 'etd' => '3-4 hari'],
            ['code' => 'JNE-YES', 'name' => 'JNE YES', 'cost' => 20000, 'etd' => '1 hari'],
        ],
    ];

    public function isConfigured(): bool
    {
        return filled(config('services.rajaongkir.key'));
    }

    /**
     * Cari kota tujuan. Memakai RajaOngkir bila tersedia, jika tidak
     * memakai daftar kota cadangan.
     */
    public function cities(string $search = ''): array
    {
        $search = trim($search);

        if (! $this->isConfigured()) {
            if ($search === '') {
                return self::FALLBACK_CITIES;
            }

            $needle = mb_strtolower($search);

            return array_values(array_filter(
                self::FALLBACK_CITIES,
                fn (array $city) => str_contains(mb_strtolower($city['label']), $needle),
            ));
        }

        try {
            $response = Http::withHeaders(['key' => config('services.rajaongkir.key')])
                ->timeout(10)
                ->get(rtrim(config('services.rajaongkir.base_url'), '/') . '/city', array_filter([
                    'province' => null,
                    'id' => null,
                ]));

            if (! $response->successful()) {
                return self::FALLBACK_CITIES;
            }

            $cities = $response->json('rajaongkir.results', []);

            return collect($cities)
                ->map(fn (array $city) => [
                    'id' => (string) $city['city_id'],
                    'label' => $city['type'] . ' ' . $city['city_name'] . ', ' . $city['province'],
                    'city_name' => $city['city_name'],
                    'province' => $city['province'],
                    'type' => $city['type'],
                ])
                ->filter(function (array $city) use ($search) {
                    return $search === ''
                        || str_contains(mb_strtolower($city['label']), mb_strtolower($search));
                })
                ->values()
                ->all();
        } catch (\Throwable $exception) {
            Log::warning('RajaOngkir city lookup failed', ['error' => $exception->getMessage()]);

            return self::FALLBACK_CITIES;
        }
    }

    /**
     * Daftar layanan + tarif untuk kota tujuan.
     *
     * @return array<int, array{code: string, name: string, cost: int, etd: string}>
     */
    public function costs(string $courier, ?string $destinationCityId, int $weight = 1000): array
    {
        if ($courier === 'toko') {
            return self::FALLBACK_COSTS['toko'];
        }

        if (! $this->isConfigured() || ! $destinationCityId || ! config('services.rajaongkir.origin_city_id')) {
            return self::FALLBACK_COSTS[$courier] ?? [];
        }

        try {
            $response = Http::withHeaders(['key' => config('services.rajaongkir.key')])
                ->asForm()
                ->timeout(10)
                ->post(rtrim(config('services.rajaongkir.base_url'), '/') . '/cost', [
                    'origin' => config('services.rajaongkir.origin_city_id'),
                    'destination' => $destinationCityId,
                    'weight' => max($weight, 1),
                    'courier' => strtolower($courier),
                ]);

            if (! $response->successful()) {
                return self::FALLBACK_COSTS[$courier] ?? [];
            }

            $services = $response->json('rajaongkir.results.0.costs', []);

            $options = collect($services)->map(function (array $service) {
                $detail = $service['cost'][0] ?? [];

                return [
                    'code' => strtoupper($service['service'] ?? ''),
                    'name' => ($service['description'] ?? 'Layanan') . ' (' . ($service['service'] ?? '') . ')',
                    'cost' => (int) ($detail['value'] ?? 0),
                    'etd' => trim((string) ($detail['etd'] ?? '')) ?: '-',
                ];
            })->filter(fn (array $option) => $option['cost'] > 0)->values()->all();

            return $options ?: (self::FALLBACK_COSTS[$courier] ?? []);
        } catch (\Throwable $exception) {
            Log::warning('RajaOngkir cost lookup failed', ['error' => $exception->getMessage()]);

            return self::FALLBACK_COSTS[$courier] ?? [];
        }
    }

    /**
     * Hitung ongkir final di server agar nominal dari client tidak bisa dipalsukan.
     */
    public function resolveCost(string $courier, ?string $destinationCityId, int $weight, ?string $service = null): array
    {
        $options = $this->costs($courier, $destinationCityId, $weight);

        if ($options === []) {
            return ['cost' => 0, 'etd' => null, 'service' => $service];
        }

        $selected = null;

        if ($service) {
            $needle = mb_strtolower($service);
            $selected = collect($options)->first(function (array $option) use ($needle) {
                return mb_strtolower($option['code']) === $needle
                    || mb_strtolower($option['name']) === $needle
                    || str_contains(mb_strtolower($option['name']), $needle);
            });
        }

        $selected ??= $options[0];

        return [
            'cost' => (int) $selected['cost'],
            'etd' => $selected['etd'] ?? null,
            'service' => $selected['name'] ?? $service,
        ];
    }

    /**
     * Lacak resi. Bila endpoint tracking belum dikonfigurasi, kembalikan
     * riwayat lokal berdasarkan status pesanan.
     */
    public function track(Order $order): array
    {
        $trackingUrl = config('services.rajaongkir.tracking_url');
        $trackingKey = config('services.rajaongkir.tracking_key');

        if ($trackingUrl && $order->tracking_number) {
            try {
                $response = Http::withHeaders(array_filter([
                    'key' => $trackingKey ?: config('services.rajaongkir.key'),
                    'Authorization' => $trackingKey ? 'Bearer ' . $trackingKey : null,
                ]))
                    ->timeout(10)
                    ->get($trackingUrl, [
                        'waybill' => $order->tracking_number,
                        'courier' => strtolower((string) $order->courier),
                    ]);

                if ($response->successful()) {
                    $manifest = $response->json('rajaongkir.result.manifest')
                        ?? $response->json('data.manifest')
                        ?? [];

                    return [
                        'provider' => 'api',
                        'tracking_number' => $order->tracking_number,
                        'status' => $order->status,
                        'manifest' => collect($manifest)->map(fn (array $item) => [
                            'time' => trim(($item['manifest_date'] ?? '') . ' ' . ($item['manifest_time'] ?? '')),
                            'description' => $item['manifest_description'] ?? '-',
                            'location' => $item['city_name'] ?? null,
                        ])->all(),
                    ];
                }
            } catch (\Throwable $exception) {
                Log::warning('Tracking lookup failed', ['error' => $exception->getMessage()]);
            }
        }

        return [
            'provider' => 'lokal',
            'tracking_number' => $order->tracking_number,
            'status' => $order->status,
            'manifest' => $this->localTimeline($order),
        ];
    }

    private function localTimeline(Order $order): array
    {
        $timeline = [
            [
                'time' => optional($order->ordered_at ?? $order->created_at)->toDateTimeString(),
                'description' => 'Pesanan dibuat.',
                'location' => null,
            ],
        ];

        if ($order->paid_at) {
            $timeline[] = [
                'time' => $order->paid_at->toDateTimeString(),
                'description' => 'Pembayaran dikonfirmasi.',
                'location' => null,
            ];
        }

        if ($order->shipped_at) {
            $timeline[] = [
                'time' => $order->shipped_at->toDateTimeString(),
                'description' => 'Pesanan diserahkan ke kurir.',
                'location' => null,
            ];
        }

        if ($order->status === Order::STATUS_SHIPPING) {
            $timeline[] = [
                'time' => now()->toDateTimeString(),
                'description' => 'Pesanan sedang dalam pengiriman.',
                'location' => $order->destination_city,
            ];
        }

        if ($order->status === Order::STATUS_COMPLETED) {
            $timeline[] = [
                'time' => optional($order->updated_at)->toDateTimeString(),
                'description' => 'Pesanan diterima.',
                'location' => $order->destination_city,
            ];
        }

        if ($order->status === Order::STATUS_FAILED) {
            $timeline[] = [
                'time' => optional($order->updated_at)->toDateTimeString(),
                'description' => 'Pengiriman gagal.',
                'location' => $order->destination_city,
            ];
        }

        return array_reverse($timeline);
    }
}
