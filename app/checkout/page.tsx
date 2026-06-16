"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, MapPin, Plus, CreditCard, Banknote } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSession } from 'next-auth/react';
import BackButton from '@/components/BackButton';

interface Address {
  id: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
}

interface CartItem {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price: number;
    image: string;
  };
}

export default function CheckoutPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<string>('');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    recipientName: '',
    phone: '',
    addressLine: '',
    city: '',
    province: '',
    postalCode: '',
  });

  useEffect(() => {
    if (!session) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [session]);

  const fetchData = async () => {
    try {
      const [cartRes, addressesRes] = await Promise.all([
        fetch('/api/cart'),
        fetch('/api/user/addresses'),
      ]);
      
      const cartData = await cartRes.json();
      const addressesData = await addressesRes.json();
      
      setCartItems(cartData.cartItems || []);
      setAddresses(addressesData.addresses || []);
      
      const defaultAddress = addressesData.addresses?.find((a: Address) => a.isDefault);
      if (defaultAddress) {
        setSelectedAddress(defaultAddress.id);
      } else if (addressesData.addresses?.length > 0) {
        setSelectedAddress(addressesData.addresses[0].id);
      }
    } catch (error) {
      toast.error('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  const subtotal = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const shippingFee = subtotal > 500000 ? 0 : 20000;
  const total = subtotal + shippingFee;

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/user/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newAddress, isDefault: addresses.length === 0 }),
      });
      
      if (res.ok) {
        const data = await res.json();
        setAddresses([...addresses, data.address]);
        setSelectedAddress(data.address.id);
        setShowAddressForm(false);
        setNewAddress({ recipientName: '', phone: '', addressLine: '', city: '', province: '', postalCode: '' });
        toast.success('Alamat ditambahkan');
      } else {
        toast.error('Gagal menambah alamat');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    }
  };

  const handleSubmitOrder = async () => {
    if (!selectedAddress) {
      toast.error('Pilih alamat pengiriman');
      return;
    }
    if (!paymentMethod) {
      toast.error('Pilih metode pembayaran');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          addressId: selectedAddress,
          paymentMethod,
          totalAmount: total,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success('Pesanan berhasil dibuat!');
        router.push(`/user/orders/${data.order.id}`);
      } else {
        const error = await res.json();
        toast.error(error.error || 'Gagal membuat pesanan');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    router.push('/cart');
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8">
       <BackButton className="mb-4" />
      <Link href="/cart" className="inline-flex items-center text-gray-600 hover:text-blue-600 mb-6">
        <ArrowLeft size={20} className="mr-2" /> Kembali ke Keranjang
      </Link>

      <h1 className="text-2xl font-bold mb-8">Checkout</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Alamat Pengiriman */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <MapPin size={20} /> Alamat Pengiriman
              </h2>
              <button
                onClick={() => setShowAddressForm(!showAddressForm)}
                className="text-blue-600 text-sm flex items-center gap-1"
              >
                <Plus size={16} /> Tambah Alamat
              </button>
            </div>

            {showAddressForm && (
              <form onSubmit={handleAddAddress} className="mb-4 p-4 bg-gray-50 rounded-lg space-y-3">
                <input
                  type="text"
                  placeholder="Nama Penerima"
                  value={newAddress.recipientName}
                  onChange={(e) => setNewAddress({ ...newAddress, recipientName: e.target.value })}
                  className="w-full px-3 py-2 border rounded"
                  required
                />
                <input
                  type="text"
                  placeholder="No. HP"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  className="w-full px-3 py-2 border rounded"
                  required
                />
                <textarea
                  placeholder="Alamat Lengkap"
                  value={newAddress.addressLine}
                  onChange={(e) => setNewAddress({ ...newAddress, addressLine: e.target.value })}
                  className="w-full px-3 py-2 border rounded"
                  rows={2}
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Kota"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    className="px-3 py-2 border rounded"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Provinsi"
                    value={newAddress.province}
                    onChange={(e) => setNewAddress({ ...newAddress, province: e.target.value })}
                    className="px-3 py-2 border rounded"
                    required
                  />
                </div>
                <input
                  type="text"
                  placeholder="Kode Pos"
                  value={newAddress.postalCode}
                  onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                  className="w-full px-3 py-2 border rounded"
                  required
                />
                <div className="flex gap-2">
                  <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(false)}
                    className="bg-gray-300 px-4 py-2 rounded"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}

            {addresses.length === 0 && !showAddressForm ? (
              <p className="text-gray-500 text-center py-4">
                Belum ada alamat. Silakan tambah alamat terlebih dahulu.
              </p>
            ) : (
              <div className="space-y-3">
                {addresses.map((address) => (
                  <label key={address.id} className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      name="address"
                      value={address.id}
                      checked={selectedAddress === address.id}
                      onChange={(e) => setSelectedAddress(e.target.value)}
                      className="mt-1"
                    />
                    <div>
                      <p className="font-semibold">{address.recipientName}</p>
                      <p className="text-sm text-gray-600">{address.phone}</p>
                      <p className="text-sm text-gray-600">{address.addressLine}</p>
                      <p className="text-sm text-gray-600">
                        {address.city}, {address.province} - {address.postalCode}
                      </p>
                      {address.isDefault && (
                        <span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded">Default</span>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Metode Pembayaran */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <CreditCard size={20} /> Metode Pembayaran
            </h2>
            <div className="space-y-3">
              {['BCA', 'MANDIRI', 'OVO', 'GOPAY', 'QRIS'].map((method) => (
                <label key={method} className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    checked={paymentMethod === method}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <Banknote size={20} className="text-gray-600" />
                  <span>{method}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Order Items */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Pesanan Anda</h2>
            <div className="space-y-3">
              {cartItems.map((item) => (
                <div key={item.id} className="flex gap-3 py-2 border-b">
                  <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                    {item.product.image ? (
                      <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover rounded" />
                    ) : (
                      <CreditCard size={20} className="text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{item.product.name}</p>
                    <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-semibold text-sm">
                    Rp {(item.product.price * item.quantity).toLocaleString('id-ID')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-white rounded-lg shadow p-6 h-fit sticky top-20">
          <h2 className="text-lg font-semibold mb-4">Ringkasan Pesanan</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Subtotal</span>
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
            onClick={handleSubmitOrder}
            disabled={submitting || !selectedAddress || !paymentMethod}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Memproses...' : 'Buat Pesanan'}
          </button>
        </div>
      </div>
    </div>
  );
}