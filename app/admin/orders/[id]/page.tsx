"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { ArrowLeft, Truck, CheckCircle, XCircle, Package } from 'lucide-react';
import toast from 'react-hot-toast';

interface Order {
  id: string;
  orderNumber: string;
  totalAmount: number;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  trackingNumber?: string;
  courier?: string;
  createdAt: string;
  shippedAt?: string;
  deliveredAt?: string;
  user: { name: string; email: string; phone?: string };
  address: {
    recipientName: string;
    phone: string;
    addressLine: string;
    city: string;
    province: string;
    postalCode: string;
  };
  orderItems: Array<{
    quantity: number;
    price: number;
    product: { name: string; brand: string; image: string };
  }>;
  paymentConfirmations?: Array<{
    id: string;
    bank: string;
    amount: number;
    proofImage: string;
    status: string;
    adminNote?: string;
  }>;
}

const statusOptions = [
  { value: 'PENDING', label: 'Pending', icon: Package },
  { value: 'PROCESSING', label: 'Processing', icon: Package },
  { value: 'SHIPPED', label: 'Shipped', icon: Truck },
  { value: 'DELIVERED', label: 'Delivered', icon: CheckCircle },
  { value: 'CANCELLED', label: 'Cancelled', icon: XCircle },
];

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { data: session } = useSession();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [formData, setFormData] = useState({
    orderStatus: '',
    trackingNumber: '',
    courier: '',
  });

  useEffect(() => {
    if (session?.user?.role !== 'ADMIN') {
      router.push('/');
      return;
    }
    fetchOrder();
  }, [session, id]);

  const fetchOrder = async () => {
    try {
      const res = await fetch(`/api/admin/orders/${id}`);
      const data = await res.json();
      setOrder(data.order);
      setFormData({
        orderStatus: data.order.orderStatus,
        trackingNumber: data.order.trackingNumber || '',
        courier: data.order.courier || '',
      });
    } catch (error) {
      toast.error('Gagal memuat detail pesanan');
      router.push('/admin/orders');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateOrder = async () => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast.success('Status pesanan diupdate');
        fetchOrder();
      } else {
        toast.error('Gagal update');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmPayment = async (confirmationId: string, status: 'CONFIRMED' | 'REJECTED', note?: string) => {
    try {
      const res = await fetch(`/api/admin/payments/${confirmationId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, note }),
      });

      if (res.ok) {
        toast.success(status === 'CONFIRMED' ? 'Pembayaran dikonfirmasi' : 'Pembayaran ditolak');
        fetchOrder();
      } else {
        toast.error('Gagal konfirmasi pembayaran');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/orders" className="text-gray-600 hover:text-gray-800">
          <ArrowLeft size={24} />
        </Link>
        <h1 className="text-2xl font-bold">Detail Pesanan #{order.orderNumber}</h1>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Item Pesanan</h2>
            <div className="space-y-3">
              {order.orderItems.map((item, idx) => (
                <div key={idx} className="flex gap-3 py-2 border-b">
                  <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                    {item.product.image ? (
                      <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover rounded" />
                    ) : (
                      <Package size={20} className="text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">{item.product.name}</p>
                    <p className="text-sm text-gray-500">{item.product.brand}</p>
                    <p className="text-xs text-gray-400">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-semibold">Rp {(item.price * item.quantity).toLocaleString('id-ID')}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t text-right">
              <p className="text-lg font-bold">
                Total: Rp {order.totalAmount.toLocaleString('id-ID')}
              </p>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Alamat Pengiriman</h2>
            <p className="font-semibold">{order.address.recipientName}</p>
            <p className="text-sm text-gray-600">{order.address.phone}</p>
            <p className="text-sm text-gray-600">{order.address.addressLine}</p>
            <p className="text-sm text-gray-600">
              {order.address.city}, {order.address.province} - {order.address.postalCode}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Order Status Update */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Update Status</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Status Pesanan</label>
                <select
                  value={formData.orderStatus}
                  onChange={(e) => setFormData({ ...formData, orderStatus: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {statusOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              
              {(formData.orderStatus === 'SHIPPED' || formData.orderStatus === 'DELIVERED') && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Kurir</label>
                    <select
                      value={formData.courier}
                      onChange={(e) => setFormData({ ...formData, courier: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                    >
                      <option value="">Pilih Kurir</option>
                      <option value="JNE">JNE</option>
                      <option value="J&T">J&T</option>
                      <option value="SiCepat">SiCepat</option>
                      <option value="Pos Indonesia">Pos Indonesia</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">No. Resi</label>
                    <input
                      type="text"
                      value={formData.trackingNumber}
                      onChange={(e) => setFormData({ ...formData, trackingNumber: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="Masukkan nomor resi"
                    />
                  </div>
                </>
              )}

              <button
                onClick={handleUpdateOrder}
                disabled={updating}
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {updating ? 'Menyimpan...' : 'Update Status'}
              </button>
            </div>
          </div>

          {/* Payment Confirmation */}
          {order.paymentConfirmations && order.paymentConfirmations.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Konfirmasi Pembayaran</h2>
              {order.paymentConfirmations.map((payment) => (
                <div key={payment.id} className="space-y-3">
                  <div className="bg-gray-50 p-3 rounded">
                    <p><strong>Bank:</strong> {payment.bank}</p>
                    <p><strong>Jumlah:</strong> Rp {payment.amount.toLocaleString('id-ID')}</p>
                    {payment.proofImage && (
                      <a href={payment.proofImage} target="_blank" className="text-blue-600 text-sm">Lihat Bukti Bayar</a>
                    )}
                  </div>
                  {payment.status === 'PENDING' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleConfirmPayment(payment.id, 'CONFIRMED')}
                        className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
                      >
                        Konfirmasi
                      </button>
                      <button
                        onClick={() => handleConfirmPayment(payment.id, 'REJECTED', 'Bukti bayar tidak jelas')}
                        className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700"
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                  {payment.status === 'CONFIRMED' && (
                    <p className="text-green-600 text-sm">✓ Pembayaran dikonfirmasi</p>
                  )}
                  {payment.status === 'REJECTED' && (
                    <div>
                      <p className="text-red-600 text-sm">✗ Pembayaran ditolak</p>
                      {payment.adminNote && <p className="text-xs text-gray-500">Alasan: {payment.adminNote}</p>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Order Info */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Informasi Pesanan</h2>
            <div className="space-y-2 text-sm">
              <p><strong>Tanggal Order:</strong> {new Date(order.createdAt).toLocaleString('id-ID')}</p>
              <p><strong>Metode Bayar:</strong> {order.paymentMethod}</p>
              <p><strong>Status Bayar:</strong> 
                <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                  order.paymentStatus === 'PAID' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {order.paymentStatus}
                </span>
              </p>
              {order.shippedAt && (
                <p><strong>Tanggal Kirim:</strong> {new Date(order.shippedAt).toLocaleString('id-ID')}</p>
              )}
              {order.deliveredAt && (
                <p><strong>Tanggal Terima:</strong> {new Date(order.deliveredAt).toLocaleString('id-ID')}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}