<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $categories = Category::pluck('id', 'slug');
        $description = "Produk dijual dalam satuan 1 kodi / 1 box.\n"
            . "1 box berisi 5 pasang sepatu.\n"
            . "Bahan menggunakan kulit sintetis.\n"
            . "Ukuran 39-43, warna seperti di gambar.";

        $products = [
            ['Nike Pylon 1', 'Sepatu', 250000, 8, 'produk_699c6679a8d7b.jpeg'],
            ['Nike Pylon 2', 'Sepatu', 250000, 8, 'produk_699c66d1f153c.jpeg'],
            ['Nike Pylon 3', 'Sepatu', 250000, 8, 'produk_699c67daf1099.jpeg'],
            ['Nike Pylon 4', 'Sepatu', 250000, 8, 'produk_699d07a7b759c.jpeg'],
            ['Ventela', 'Sepatu', 230000, 49, 'produk_1739084540_3d79aae78bd512c25a7e.webp'],
            ['Bata', 'Sepatu', 250000, 160, 'produk_1739078227_1f951d35159ba8a14a3a.jpg'],
            ['Ardiles', 'Sepatu', 250000, 60, 'produk_1739078190_36a9fc8a4924da0e0852.jpg'],
            ['Rebook', 'Sandal', 220000, 8, 'produk_1739078442_3f09b5e5fb1037f9b154.webp'],
            ['Porto', 'Sandal', 250000, 8, 'produk_1739079136_1c57d904c99ea97d8a0e.webp'],
            ['Kicker Semar 5', 'Sandal', 200000, 8, 'produk_67acabb041a0a.jpeg'],
            ['Cirellie 01', 'Sandal', 200000, 7, 'produk_67acada738eec.jpeg'],
            ['Armod Aerox 3', 'Sandal', 200000, 4, 'produk_680073097c0a6.jpeg'],
        ];

        foreach ($products as [$name, $category, $price, $stock, $image]) {
            Product::updateOrCreate(
                ['slug' => Str::slug($name)],
                [
                    'category_id' => $categories[$category] ?? null,
                    'name' => $name,
                    'description' => $description,
                    'price' => $price,
                    'stock' => $stock,
                    'image' => $image,
                    'is_active' => true,
                ]
            );
        }
    }
}
