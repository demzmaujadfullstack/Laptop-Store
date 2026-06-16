"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { ShoppingCart, Star, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import BackButton from '@/components/BackButton'

interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  stock: number;
  image: string;
  category: { id: string; name: string };
}

export default function ProductsPage() {
  const { data: session } = useSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [addingToCart, setAddingToCart] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, [searchQuery]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const url = searchQuery 
        ? `/api/products?search=${encodeURIComponent(searchQuery)}&limit=20` 
        : '/api/products?limit=20';
      
      const res = await fetch(url);
      const data = await res.json();
      
      if (res.ok) {
        setProducts(data.products || []);
      } else {
        toast.error('Gagal memuat produk');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Terjadi kesalahan');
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
        const error = await res.json();
        toast.error(error.error || 'Gagal menambahkan');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    } finally {
      setAddingToCart(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      <div className="container mx-auto px-4">
        <BackButton className="mb-4" />
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-4">Semua Produk Laptop</h1>
          <p className="text-gray-600 mb-6">Temukan laptop impianmu dari berbagai brand ternama</p>
          
          {/* Search Bar */}
          <div className="flex gap-4 max-w-md">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Cari laptop..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            </div>
          </div>
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500">Tidak ada produk ditemukan</p>
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')} 
                className="mt-2 text-blue-600 hover:underline"
              >
                Hapus pencarian
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <div key={product.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <Link href={`/product/${product.id}`}>
                  <div className="h-48 bg-gray-100 overflow-hidden">
                    {product.image ? (
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="w-full h-full object-cover hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-6xl">💻</div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                        {product.category?.name || 'Laptop'}
                      </span>
                    </div>
                    <h3 className="font-semibold text-lg mb-1 line-clamp-1 hover:text-blue-600 transition">
                      {product.name}
                    </h3>
                    <p className="text-gray-500 text-sm mb-2">{product.brand}</p>
                    <div className="flex items-center gap-1 mb-2">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={14} className={i < 4 ? "fill-yellow-400 text-yellow-400" : "fill-gray-200 text-gray-200"} />
                      ))}
                      <span className="text-xs text-gray-500 ml-1">(4.8)</span>
                    </div>
                    <p className="text-blue-600 font-bold text-xl">
                      Rp {product.price.toLocaleString('id-ID')}
                    </p>
                    {product.stock < 5 && product.stock > 0 && (
                      <p className="text-xs text-orange-500 mt-1">🔥 Stok terbatas: {product.stock}</p>
                    )}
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}