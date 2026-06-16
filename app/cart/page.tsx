"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Trash2, ShoppingBag, ArrowLeft, Minus, Plus, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import BackButton from '@/components/BackButton';

interface CartItem {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    brand: string;
    price: number;
    image: string;
    stock: number;
  };
}

export default function CartPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      router.push('/login');
      return;
    }
    fetchCart();
  }, [session]);

  const fetchCart = async () => {
    try {
      const res = await fetch('/api/cart');
      const data = await res.json();
      setCartItems(data.cartItems || []);
    } catch (error) {
      toast.error('Gagal memuat keranjang');
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (cartItemId: string, newQuantity: number) => {
    if (newQuantity < 1) {
      removeItem(cartItemId);
      return;
    }

    setUpdating(cartItemId);
    try {
      const res = await fetch('/api/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cartItemId, quantity: newQuantity }),
      });

      if (res.ok) {
        setCartItems(items =>
          items.map(item =>
            item.id === cartItemId ? { ...item, quantity: newQuantity } : item
          )
        );
      } else {
        const error = await res.json();
        toast.error(error.error || 'Gagal update');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    } finally {
      setUpdating(null);
    }
  };

  const removeItem = async (cartItemId: string) => {
    setUpdating(cartItemId);
    try {
      const res = await fetch(`/api/cart?id=${cartItemId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setCartItems(items => items.filter(item => item.id !== cartItemId));
        toast.success('Item dihapus');
      } else {
        toast.error('Gagal menghapus');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    } finally {
      setUpdating(null);
    }
  };

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const shippingFee = subtotal > 500000 ? 0 : 20000;
  const total = subtotal + shippingFee;

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      toast.error('Keranjang kosong');
      return;
    }
    router.push('/checkout');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <ShoppingBag size={64} className="mx-auto text-gray-400 mb-4" />
        <h2 className="text-2xl font-semibold text-gray-700 mb-2">Keranjang Kosong</h2>
        <p className="text-gray-500 mb-6">Yuk belanja laptop impianmu!</p>
        <Link href="/" className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">
          Mulai Belanja
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <BackButton className="mb-4" />
      <Link href="/" className="inline-flex items-center text-gray-600 hover:text-blue-600 mb-6">
        <ArrowLeft size={20} className="mr-2" /> Lanjutkan Belanja
      </Link>

      <h1 className="text-2xl font-bold mb-8">Keranjang Belanja ({totalItems} item)</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {cartItems.map((item) => (
            <div key={item.id} className="bg-white rounded-lg shadow p-4 flex gap-4">
              <div className="w-24 h-24 bg-gray-100 rounded-lg flex items-center justify-center">
                {item.product.image ? (
                  <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover rounded-lg" />
                ) : (
                  <ShoppingBag size={32} className="text-gray-400" />
                )}
              </div>
              
              <div className="flex-1">
                <Link href={`/product/${item.product.id}`} className="font-semibold hover:text-blue-600">
                  {item.product.name}
                </Link>
                <p className="text-sm text-gray-500">{item.product.brand}</p>
                <p className="text-blue-600 font-bold mt-1">
                  Rp {item.product.price.toLocaleString('id-ID')}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <button
                  onClick={() => removeItem(item.id)}
                  disabled={updating === item.id}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 size={18} />
                </button>
                
                <div className="flex items-center border rounded-lg">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    disabled={updating === item.id}
                    className="px-2 py-1 hover:bg-gray-100 disabled:opacity-50"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center text-sm">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    disabled={updating === item.id || item.quantity >= item.product.stock}
                    className="px-2 py-1 hover:bg-gray-100 disabled:opacity-50"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                
                <p className="text-sm font-semibold">
                  Rp {(item.product.price * item.quantity).toLocaleString('id-ID')}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="bg-white rounded-lg shadow p-6 h-fit sticky top-20">
          <h2 className="text-lg font-semibold mb-4">Ringkasan Belanja</h2>
          
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Subtotal ({totalItems} item)</span>
              <span>Rp {subtotal.toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Ongkos Kirim</span>
              <span>{shippingFee === 0 ? 'Gratis' : `Rp ${shippingFee.toLocaleString('id-ID')}`}</span>
            </div>
            <div className="border-t pt-2 mt-2">
              <div className="flex justify-between font-semibold text-lg">
                <span>Total</span>
                <span className="text-blue-600">Rp {total.toLocaleString('id-ID')}</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleCheckout}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 mt-6 flex items-center justify-center gap-2"
          >
            <CreditCard size={20} />
            Checkout
          </button>
        </div>
      </div>
    </div>
  );
}