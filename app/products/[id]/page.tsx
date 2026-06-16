"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ShoppingCart, ArrowLeft, Minus, Plus, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import BackButton from '@/components/BackButton';

interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  stock: number;
  description: string;
  image: string;
  category: { id: string; name: string };
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const res = await fetch(`/api/products/${id}`);
      if (!res.ok) throw new Error('Product not found');
      const data = await res.json();
      setProduct(data);
    } catch (error) {
      toast.error('Product tidak ditemukan');
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = async () => {
    if (!session) {
      toast.error('Silakan login terlebih dahulu');
      router.push('/login');
      return;
    }

    if (!product) return;
    if (quantity > product.stock) {
      toast.error(`Stock hanya ${product.stock}`);
      return;
    }

    setAddingToCart(true);
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, quantity }),
      });

      if (res.ok) {
        toast.success(`${quantity} ${product.name} ditambahkan ke keranjang`);
        setQuantity(1);
      } else {
        const error = await res.json();
        toast.error(error.error || 'Gagal menambahkan');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    } finally {
      setAddingToCart(false);
    }
  };

  const buyNow = async () => {
    await addToCart();
    router.push('/cart');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Product tidak ditemukan</p>
        <Link href="/" className="text-blue-600 mt-4 inline-block">Kembali ke Beranda</Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <BackButton className="mb-4" />
      <Link href="/" className="inline-flex items-center text-gray-600 hover:text-blue-600 mb-6">
        <ArrowLeft size={20} className="mr-2" /> Kembali
      </Link>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="grid md:grid-cols-2 gap-8 p-6">
          {/* Product Image */}
          <div className="bg-gray-100 rounded-lg flex items-center justify-center p-8">
            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                className="max-w-full h-auto object-contain"
              />
            ) : (
              <div className="text-gray-400 text-center">No Image</div>
            )}
          </div>

          {/* Product Info */}
          <div>
            <div className="mb-2">
              <span className="text-sm text-blue-600 bg-blue-50 px-2 py-1 rounded">
                {product.category?.name}
              </span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
            <p className="text-gray-600 mb-4">{product.brand}</p>
            <p className="text-3xl font-bold text-blue-600 mb-4">
              Rp {product.price.toLocaleString('id-ID')}
            </p>
            
            <div className="border-t border-b py-4 my-4">
              <p className="text-gray-700 whitespace-pre-line">{product.description}</p>
            </div>

            <div className="mb-4">
              <span className={`inline-flex items-center px-2 py-1 rounded text-sm ${product.stock > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {product.stock > 0 ? `Stock: ${product.stock}` : 'Stok Habis'}
              </span>
            </div>

            {product.stock > 0 && (
              <>
                <div className="flex items-center gap-4 mb-6">
                  <span className="text-gray-700">Quantity:</span>
                  <div className="flex items-center border rounded-lg">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-3 py-2 hover:bg-gray-100"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="w-12 text-center">{quantity}</span>
                    <button
                      onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                      className="px-3 py-2 hover:bg-gray-100"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={addToCart}
                    disabled={addingToCart}
                    className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-semibold hover:bg-gray-300 disabled:opacity-50"
                  >
                    <ShoppingCart size={20} className="inline mr-2" />
                    {addingToCart ? 'Menambahkan...' : 'Tambah ke Keranjang'}
                  </button>
                  <button
                    onClick={buyNow}
                    className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700"
                  >
                    Beli Sekarang
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}