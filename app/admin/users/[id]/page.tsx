"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { Mail, Phone, Calendar, Package, MapPin, ArrowLeft, User, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import BackButton from '@/components/BackButton';

interface UserDetail {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  bio: string | null;
  createdAt: string;
  orders: Array<{
    id: string;
    orderNumber: string;
    totalAmount: number;
    orderStatus: string;
    createdAt: string;
  }>;
  addresses: Array<{
    id: string;
    recipientName: string;
    addressLine: string;
    city: string;
    isDefault: boolean;
  }>;
}

export default function AdminUserDetail() {
  const { id } = useParams();
  const { data: session, status } = useSession();
  const router = useRouter();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }
    if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/');
      return;
    }
    if (status === 'authenticated') {
      fetchUserDetail();
    }
  }, [status, session, router, id]);

  const fetchUserDetail = async () => {
    try {
      const res = await fetch(`/api/admin/users/${id}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setUser(data.user);
    } catch (error) {
      toast.error('Gagal memuat detail user');
      router.push('/admin/users');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  if (status === 'loading' || loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <BackButton defaultUrl="/admin/users" />
          <h1 className="text-2xl font-bold">Detail User</h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm p-6 text-center">
              <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-3xl font-bold mx-auto mb-4">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <h2 className="text-xl font-bold">{user.name}</h2>
              <p className="text-gray-500 text-sm mt-1">{user.email}</p>
              <div className="mt-2">
                <span className={`px-2 py-1 text-xs rounded-full ${
                  user.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'
                }`}>
                  {user.role === 'ADMIN' ? 'Administrator' : 'User Biasa'}
                </span>
              </div>
              
              <div className="mt-6 text-left space-y-3">
                <div className="flex items-center gap-2 text-gray-600">
                  <Mail size={16} />
                  <span className="text-sm">{user.email}</span>
                </div>
                {user.phone && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone size={16} />
                    <span className="text-sm">{user.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-gray-600">
                  <Calendar size={16} />
                  <span className="text-sm">Bergabung: {formatDate(user.createdAt)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Orders & Addresses */}
          <div className="lg:col-span-2 space-y-6">
            {/* Orders History */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Package size={20} /> Riwayat Pesanan ({user.orders.length})
              </h3>
              {user.orders.length === 0 ? (
                <p className="text-gray-500 text-center py-4">Belum ada pesanan</p>
              ) : (
                <div className="space-y-3">
                  {user.orders.map((order) => (
                    <div key={order.id} className="border rounded-lg p-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-mono text-sm font-semibold">{order.orderNumber}</p>
                          <p className="text-xs text-gray-500">{formatDate(order.createdAt)}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-blue-600">
                            Rp {order.totalAmount.toLocaleString('id-ID')}
                          </p>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            order.orderStatus === 'DELIVERED' ? 'bg-green-100 text-green-700' :
                            order.orderStatus === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {order.orderStatus}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Addresses */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <MapPin size={20} /> Alamat Tersimpan ({user.addresses.length})
              </h3>
              {user.addresses.length === 0 ? (
                <p className="text-gray-500 text-center py-4">Belum ada alamat</p>
              ) : (
                <div className="space-y-3">
                  {user.addresses.map((address) => (
                    <div key={address.id} className="border rounded-lg p-3">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{address.recipientName}</p>
                        {address.isDefault && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Default</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{address.addressLine}</p>
                      <p className="text-sm text-gray-600">{address.city}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}