"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Package, Eye, Clock, CheckCircle, Truck, XCircle, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';
import BackButton from '@/components/BackButton';

interface Order {
  id: string;
  orderNumber: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  createdAt: string;
  trackingNumber?: string;
  courier?: string;
  orderItems: Array<{
    quantity: number;
    price: number;
    product: { name: string; image: string; brand: string };
  }>;
  address: {
    recipientName: string;
    city: string;
  };
}

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  PENDING: { label: 'Menunggu Konfirmasi', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  PROCESSING: { label: 'Diproses', color: 'bg-blue-100 text-blue-800', icon: Package },
  SHIPPED: { label: 'Dikirim', color: 'bg-purple-100 text-purple-800', icon: Truck },
  DELIVERED: { label: 'Selesai', color: 'bg-green-100 text-green-800', icon: CheckCircle },
  CANCELLED: { label: 'Dibatalkan', color: 'bg-red-100 text-red-800', icon: XCircle },
};

const paymentStatusConfig: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Belum Bayar', color: 'bg-yellow-100 text-yellow-800' },
  PAID: { label: 'Lunas', color: 'bg-green-100 text-green-800' },
  FAILED: { label: 'Gagal', color: 'bg-red-100 text-red-800' },
};

export default function UserOrders() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }
    if (status === 'authenticated') {
      fetchOrders();
    }
  }, [status, router]);

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (res.ok) {
        setOrders(data.orders || []);
      } else {
        toast.error('Gagal memuat riwayat pesanan');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = filter ? orders.filter(order => order.orderStatus === filter) : orders;

  if (status === 'loading' || loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <BackButton defaultUrl="/user/dashboard" />
          <h1 className="text-2xl font-bold">Riwayat Pesanan</h1>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setFilter('')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              !filter ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            Semua
          </button>
          {Object.entries(statusConfig).map(([key, config]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                filter === key ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {config.label}
            </button>
          ))}
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Package size={64} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">Belum Ada Pesanan</h3>
            <p className="text-gray-500 mb-6">Yuk mulai belanja laptop impianmu!</p>
            <Link href="/products" className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700">
              Mulai Belanja
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const StatusIcon = statusConfig[order.orderStatus]?.icon || Package;
              const paymentStatus = paymentStatusConfig[order.paymentStatus] || { label: order.paymentStatus, color: 'bg-gray-100' };
              
              return (
                <div key={order.id} className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition">
                  {/* Order Header */}
                  <div className="bg-gray-50 px-6 py-3 border-b flex flex-wrap justify-between items-center gap-2">
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-500">No. Order:</span>
                      <span className="font-mono text-sm font-semibold">{order.orderNumber}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-500">Tanggal:</span>
                      <span className="text-sm">
                        {new Date(order.createdAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 text-xs rounded-full flex items-center gap-1 ${statusConfig[order.orderStatus]?.color}`}>
                        <StatusIcon size={12} />
                        {statusConfig[order.orderStatus]?.label}
                      </span>
                      <span className={`px-2 py-1 text-xs rounded-full ${paymentStatus.color}`}>
                        <CreditCard size={12} className="inline mr-1" />
                        {paymentStatus.label}
                      </span>
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="p-6">
                    <div className="space-y-3">
                      {order.orderItems.slice(0, 2).map((item, idx) => (
                        <div key={idx} className="flex gap-4">
                          <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                            {item.product.image ? (
                              <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover rounded-lg" />
                            ) : (
                              <Package size={24} className="text-gray-400" />
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold">{item.product.name}</p>
                            <p className="text-sm text-gray-500">{item.product.brand}</p>
                            <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                          </div>
                          <p className="font-semibold">
                            Rp {(item.price * item.quantity).toLocaleString('id-ID')}
                          </p>
                        </div>
                      ))}
                      {order.orderItems.length > 2 && (
                        <p className="text-sm text-gray-500 text-center pt-2">
                          +{order.orderItems.length - 2} produk lainnya
                        </p>
                      )}
                    </div>

                    {/* Order Footer */}
                    <div className="mt-4 pt-4 border-t flex flex-wrap justify-between items-center gap-4">
                      <div className="text-sm text-gray-500">
                        Pengiriman ke: <span className="font-medium text-gray-700">{order.address?.recipientName}</span>
                        , {order.address?.city}
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-sm text-gray-500">Total Belanja</p>
                          <p className="text-xl font-bold text-blue-600">
                            Rp {order.totalAmount.toLocaleString('id-ID')}
                          </p>
                        </div>
                        <Link
                          href={`/user/orders/${order.id}`}
                          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                        >
                          <Eye size={18} />
                          Detail
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}