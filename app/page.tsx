"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingCart, Eye, Star, Truck, Shield, Clock, ChevronRight, Laptop, Battery, Cpu, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSession } from 'next-auth/react';

interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  stock: number;
  image: string;
  category: { id: string; name: string };
  createdAt: string;
}

interface Category {
  id: string;
  name: string;
  image: string;
  _count?: { products: number };
}

export default function HomePage() {
  const { data: session } = useSession();
  const [latestProducts, setLatestProducts] = useState<Product[]>([]);
  const [popularProducts, setPopularProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState<string | null>(null);

  useEffect(() => {
    fetchHomeData();
  }, []);

  const fetchHomeData = async () => {
    try {
      const [latestRes, popularRes, categoriesRes] = await Promise.all([
        fetch('/api/products?limit=8'),
        fetch('/api/products/popular?limit=8'),
        fetch('/api/categories'),
      ]);
      
      const latestData = await latestRes.json();
      const popularData = await popularRes.json();
      const categoriesData = await categoriesRes.json();
      
      setLatestProducts(latestData.products || []);
      setPopularProducts(popularData.products || []);
      setCategories(categoriesData.slice(0, 6) || []);
    } catch (error) {
      console.error('Failed to fetch home data:', error);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async (productId: string, productName: string) => {
    if (!session) {
      toast.error('Silakan login terlebih dahulu');
      return;
    }

    setAddingToCart(productId);
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity: 1 }),
      });

      if (res.ok) {
        toast.success(`${productName} ditambahkan ke keranjang!`);
      } else {
        toast.error('Gagal menambahkan ke keranjang');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    } finally {
      setAddingToCart(null);
    }
  };

  const ProductCard = ({ product }: { product: Product }) => (
    <div className="group bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
      <Link href={`/product/${product.id}`}>
        <div className="relative h-48 bg-gray-100 overflow-hidden">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              <Laptop size={48} />
            </div>
          )}
          {product.stock < 5 && product.stock > 0 && (
            <span className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded">
              Stok Terbatas
            </span>
          )}
          {product.stock === 0 && (
            <span className="absolute top-2 left-2 bg-red-500 text-white text-xs px-2 py-1 rounded">
              Habis
            </span>
          )}
        </div>
        <div className="p-4">
          <h3 className="font-semibold text-lg mb-1 line-clamp-1">{product.name}</h3>
          <p className="text-gray-500 text-sm mb-2">{product.brand}</p>
          <div className="flex items-center gap-1 mb-2">
            <Star size={14} className="fill-yellow-400 text-yellow-400" />
            <Star size={14} className="fill-yellow-400 text-yellow-400" />
            <Star size={14} className="fill-yellow-400 text-yellow-400" />
            <Star size={14} className="fill-yellow-400 text-yellow-400" />
            <Star size={14} className="fill-gray-300 text-gray-300" />
            <span className="text-xs text-gray-500 ml-1">(4.0)</span>
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-blue-600 font-bold text-xl">
              Rp {product.price.toLocaleString('id-ID')}
            </span>
            <span className="text-gray-400 text-sm line-through">
              Rp {(product.price * 1.2).toLocaleString('id-ID')}
            </span>
          </div>
        </div>
      </Link>
      <div className="px-4 pb-4">
        <button
          onClick={() => addToCart(product.id, product.name)}
          disabled={product.stock === 0 || addingToCart === product.id}
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          <ShoppingCart size={18} />
          {addingToCart === product.id ? 'Menambahkan...' : 'Tambah ke Keranjang'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="absolute inset-0 bg-black opacity-20"></div>
        <div className="container mx-auto px-4 py-16 md:py-24 relative z-10">
          <div className="max-w-2xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Temukan Laptop Impianmu
            </h1>
            <p className="text-lg md:text-xl mb-8 opacity-90">
              Dapatkan laptop terbaik dengan harga terjangkau. Garansi resmi dan gratis ongkir!
            </p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/products"
                className="bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors flex items-center gap-2"
              >
                Belanja Sekarang <ChevronRight size={20} />
              </Link>
              <Link
                href="/promo"
                className="border-2 border-white px-6 py-3 rounded-lg font-semibold hover:bg-white hover:text-blue-600 transition-colors"
              >
                Lihat Promo
              </Link>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 120L60 110C120 100 240 80 360 75C480 70 600 80 720 85C840 90 960 90 1080 85C1200 80 1320 70 1380 65L1440 60V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z" fill="white"/>
          </svg>
        </div>
      </section>

      {/* Features */}
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="flex items-center gap-4 p-4">
              <Truck size={40} className="text-blue-600" />
              <div>
                <h3 className="font-semibold">Gratis Ongkir</h3>
                <p className="text-sm text-gray-500">Minimal belanja Rp500.000</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4">
              <Shield size={40} className="text-blue-600" />
              <div>
                <h3 className="font-semibold">Garansi Resmi</h3>
                <p className="text-sm text-gray-500">Garansi 1 tahun</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4">
              <Clock size={40} className="text-blue-600" />
              <div>
                <h3 className="font-semibold">Pengiriman Cepat</h3>
                <p className="text-sm text-gray-500">Sampai dalam 1-3 hari</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-4">
              <Zap size={40} className="text-blue-600" />
              <div>
                <h3 className="font-semibold">Amankan Transaksi</h3>
                <p className="text-sm text-gray-500">Pembayaran 100% aman</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-12 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-bold">Kategori Populer</h2>
              <p className="text-gray-500 mt-1">Pilih sesuai kebutuhanmu</p>
            </div>
            <Link href="/categories" className="text-blue-600 hover:text-blue-700 flex items-center gap-1">
              Lihat Semua <ChevronRight size={18} />
            </Link>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/?category=${category.id}`}
                className="group bg-white rounded-xl p-4 text-center shadow-sm hover:shadow-md transition-all hover:-translate-y-1"
              >
                <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center mb-3 group-hover:bg-blue-600 transition-colors">
                  {category.name === 'Gaming Laptop' && <Cpu size={32} className="text-blue-600 group-hover:text-white" />}
                  {category.name === 'Ultrabook' && <Laptop size={32} className="text-blue-600 group-hover:text-white" />}
                  {category.name === 'Business Laptop' && <Shield size={32} className="text-blue-600 group-hover:text-white" />}
                  {!['Gaming Laptop', 'Ultrabook', 'Business Laptop'].includes(category.name) && <Laptop size={32} className="text-blue-600 group-hover:text-white" />}
                </div>
                <h3 className="font-semibold text-sm">{category.name}</h3>
                <p className="text-xs text-gray-500 mt-1">{category._count?.products || 0} produk</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Products */}
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-bold">Produk Terbaru</h2>
              <p className="text-gray-500 mt-1">Koleksi laptop terbaru untukmu</p>
            </div>
            <Link href="/products" className="text-blue-600 hover:text-blue-700 flex items-center gap-1">
              Lihat Semua <ChevronRight size={18} />
            </Link>
          </div>
          
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {latestProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Banner Promo */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-8 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 opacity-10">
              <Laptop size={200} />
            </div>
            <div className="relative z-10">
              <h3 className="text-2xl font-bold mb-2">Diskon Akhir Tahun!</h3>
              <p className="mb-4">Dapatkan diskon hingga 50% untuk semua produk pilihan</p>
              <Link href="/promo" className="inline-block bg-white text-orange-600 px-6 py-2 rounded-lg font-semibold hover:bg-gray-100">
                Lihat Promo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Products */}
      <section className="py-12 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-bold">Produk Terlaris</h2>
              <p className="text-gray-500 mt-1">Paling banyak dibeli bulan ini</p>
            </div>
            <Link href="/products?sort=popular" className="text-blue-600 hover:text-blue-700 flex items-center gap-1">
              Lihat Semua <ChevronRight size={18} />
            </Link>
          </div>
          
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {popularProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold">Apa Kata Pelanggan?</h2>
            <p className="text-gray-500 mt-1">Lebih dari 1000+ pelanggan puas dengan pelayanan kami</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: "Budi Santoso",
                role: "Mahasiswa",
                comment: "Laptop yang saya beli sesuai dengan spesifikasi. Pengiriman cepat dan packing aman. Recommended!",
                rating: 5,
              },
              {
                name: "Siti Rahayu",
                role: "Freelancer",
                comment: "Pelayanannya ramah, respon cepat. Laptop original dengan harga bersaing. Pasti belanja lagi disini.",
                rating: 5,
              },
              {
                name: "Andi Wijaya",
                role: "Gamer",
                comment: "Gaming laptop performance mantap! Pengiriman cuma 2 hari. Garansi resmi bikin tenang.",
                rating: 4,
              },
            ].map((testimonial, idx) => (
              <div key={idx} className="bg-gray-50 rounded-xl p-6 shadow-sm">
                <div className="flex gap-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={16}
                      className={i < testimonial.rating ? "fill-yellow-400 text-yellow-400" : "fill-gray-300 text-gray-300"}
                    />
                  ))}
                </div>
                <p className="text-gray-600 mb-4">"{testimonial.comment}"</p>
                <div>
                  <p className="font-semibold">{testimonial.name}</p>
                  <p className="text-sm text-gray-500">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-blue-600">
        <div className="container mx-auto px-4 text-center text-white">
          <h2 className="text-3xl font-bold mb-4">Siap Punya Laptop Baru?</h2>
          <p className="text-lg mb-6 opacity-90">Dapatkan penawaran terbaik dan gratis konsultasi sebelum membeli</p>
          <Link
            href="/products"
            className="inline-block bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
          >
            Mulai Belanja Sekarang
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white pt-12 pb-6">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Laptop size={24} />
                <span className="text-xl font-bold">LaptopStore</span>
              </div>
              <p className="text-gray-400 text-sm">
                Toko laptop terpercaya dengan berbagai pilihan laptop terbaik dari brand ternama.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Tentang Kami</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link href="/about" className="hover:text-white">Tentang Perusahaan</Link></li>
                <li><Link href="/career" className="hover:text-white">Karir</Link></li>
                <li><Link href="/blog" className="hover:text-white">Blog</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Bantuan</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
                <li><Link href="/shipping" className="hover:text-white">Info Pengiriman</Link></li>
                <li><Link href="/returns" className="hover:text-white">Kebijakan Return</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Hubungi Kami</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>📞 (021) 1234-5678</li>
                <li>📧 cs@laptopstore.com</li>
                <li>🏠 Jakarta, Indonesia</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 text-center text-sm text-gray-400">
            <p>&copy; 2024 LaptopStore. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}