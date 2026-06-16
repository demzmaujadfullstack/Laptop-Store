"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Package, Truck, CheckCircle, XCircle, Clock, CreditCard, Upload, Eye, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import BackButton from '@/components/BackButton';
import { generateInvoice } from '@/components/InvoicePDF';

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
    createdAt: string;
  }>;
}

const statusSteps = [
  { status: 'PENDING', label: 'Menunggu', icon: Clock },
  { status: 'PROCESSING', label: 'Diproses', icon: Package },
  { status: 'SHIPPED', label: 'Dikirim', icon: Truck },
  { status: 'DELIVERED', label: 'Diterima', icon: CheckCircle },
];

export default function UserOrderDetail() {
  const { id } = useParams();
  const { data: session } = useSession();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    bank: '',
    amount: '',
    proofImage: null as File | null,
  });
  const [proofPreview, setProofPreview] = useState('');

  useEffect(() => {
    if (!session) {
      router.push('/login');
      return;
    }
    fetchOrder();
  }, [session, id]);

  const fetchOrder = async () => {
    try {
      const res = await fetch(`/api/orders/${id}`);
      const data = await res.json();
      setOrder(data.order);
    } catch (error) {
      toast.error('Gagal memuat detail pesanan');
      router.push('/user/orders');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentProofChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPaymentForm({ ...paymentForm, proofImage: file });
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!paymentForm.bank || !paymentForm.amount || !paymentForm.proofImage) {
      toast.error('Lengkapi semua field');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('bank', paymentForm.bank);
    formData.append('amount', paymentForm.amount);
    formData.append('proofImage', paymentForm.proofImage);

    try {
      const res = await fetch(`/api/orders/${id}/payment`, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        toast.success('Bukti pembayaran berhasil diupload! Menunggu konfirmasi admin.');
        setShowPaymentModal(false);
        setPaymentForm({ bank: '', amount: '', proofImage: null });
        setProofPreview('');
        fetchOrder();
      } else {
        const error = await res.json();
        toast.error(error.error || 'Gagal upload bukti bayar');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    } finally {
      setUploading(false);
    }
  };

  const getCurrentStepIndex = () => {
    const currentStatus = order?.orderStatus || 'PENDING';
    return statusSteps.findIndex(step => step.status === currentStatus);
  };

  const downloadInvoice = () => {
    if (order) {
      try {
        generateInvoice(order);
        toast.success('Invoice berhasil di download');
      } catch (error) {
        console.error('Download error:', error);
        toast.error('Gagal download invoice');
      }
    } else {
      toast.error('Data pesanan tidak ditemukan');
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

  const canUploadPayment = order.paymentStatus === 'PENDING' && 
                           order.orderStatus !== 'CANCELLED' &&
                           (!order.paymentConfirmations || order.paymentConfirmations.length === 0 ||
                            order.paymentConfirmations[order.paymentConfirmations.length - 1]?.status === 'REJECTED');

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <BackButton defaultUrl="/user/orders" />
        <h1 className="text-2xl font-bold">Detail Pesanan #{order.orderNumber}</h1>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Tracking Timeline */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-6">Status Pesanan</h2>
            <div className="relative">
              <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-200 -z-10"></div>
              <div 
                className="absolute top-5 left-0 h-0.5 bg-blue-600 transition-all duration-500 -z-10"
                style={{ width: `${(getCurrentStepIndex() / (statusSteps.length - 1)) * 100}%` }}
              ></div>
              <div className="flex justify-between">
                {statusSteps.map((step, idx) => {
                  const isCompleted = idx <= getCurrentStepIndex();
                  const Icon = step.icon;
                  return (
                    <div key={step.status} className="text-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2
                        ${isCompleted ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                        <Icon size={20} />
                      </div>
                      <p className={`text-xs font-medium ${isCompleted ? 'text-blue-600' : 'text-gray-500'}`}>
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
            
            {/* Tracking Info */}
            {order.trackingNumber && (
              <div className="mt-6 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm">
                  <strong>Kurir:</strong> {order.courier} | 
                  <strong> No. Resi:</strong> {order.trackingNumber}
                  {order.trackingNumber && (
                    <a 
                      href={`https://cekresi.com/${order.courier?.toLowerCase()}/${order.trackingNumber}`}
                      target="_blank"
                      className="ml-2 text-blue-600 text-xs"
                    >
                      Lacak →
                    </a>
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Order Items */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Item Pesanan</h2>
            <div className="space-y-3">
              {order.orderItems.map((item, idx) => (
                <div key={idx} className="flex gap-3 py-2 border-b">
                  <div className="w-16 h-16 bg-gray-100 rounded flex items-center justify-center">
                    {item.product.image ? (
                      <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover rounded" />
                    ) : (
                      <Package size={24} className="text-gray-400" />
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
          {/* Payment Status */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <CreditCard size={20} /> Status Pembayaran
            </h2>
            <div className={`p-3 rounded-lg mb-4 ${
              order.paymentStatus === 'PAID' ? 'bg-green-50' :
              order.paymentStatus === 'PENDING' ? 'bg-yellow-50' : 'bg-red-50'
            }`}>
              <p className={`font-semibold ${
                order.paymentStatus === 'PAID' ? 'text-green-700' :
                order.paymentStatus === 'PENDING' ? 'text-yellow-700' : 'text-red-700'
              }`}>
                {order.paymentStatus === 'PAID' ? '✓ Lunas' :
                 order.paymentStatus === 'PENDING' ? '⏳ Menunggu Pembayaran' : '✗ Gagal'}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                Metode: {order.paymentMethod}
              </p>
            </div>

            {/* Payment History */}
            {order.paymentConfirmations && order.paymentConfirmations.length > 0 && (
              <div className="mt-3">
                <p className="text-sm font-medium mb-2">Riwayat Upload Bukti Bayar:</p>
                {order.paymentConfirmations.map((payment) => (
                  <div key={payment.id} className="text-sm border-l-2 pl-3 py-1 mb-2">
                    <p className="text-gray-600">{new Date(payment.createdAt).toLocaleString()}</p>
                    <p>Bank: {payment.bank} - Rp {payment.amount.toLocaleString('id-ID')}</p>
                    {payment.proofImage && (
                      <a href={payment.proofImage} target="_blank" className="text-blue-600 text-xs flex items-center gap-1">
                        <Eye size={12} /> Lihat Bukti
                      </a>
                    )}
                    <p className={`text-xs ${
                      payment.status === 'CONFIRMED' ? 'text-green-600' :
                      payment.status === 'REJECTED' ? 'text-red-600' : 'text-yellow-600'
                    }`}>
                      Status: {payment.status === 'CONFIRMED' ? 'Dikonfirmasi' :
                               payment.status === 'REJECTED' ? 'Ditolak' : 'Menunggu Konfirmasi'}
                    </p>
                    {payment.adminNote && (
                      <p className="text-xs text-red-500">Catatan Admin: {payment.adminNote}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {canUploadPayment && (
              <button
                onClick={() => setShowPaymentModal(true)}
                className="w-full mt-4 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
              >
                <Upload size={18} /> Upload Bukti Pembayaran
              </button>
            )}
          </div>

          {/* Download Invoice Button */}
          <button
            onClick={downloadInvoice}
            className="w-full bg-blue-600 text-white py-3 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition"
          >
            <Download size={18} />
            Download Invoice PDF
          </button>

          {/* Order Info */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Informasi Pesanan</h2>
            <div className="space-y-2 text-sm">
              <p><strong>Tanggal Order:</strong> {new Date(order.createdAt).toLocaleString('id-ID')}</p>
              <p><strong>Metode Bayar:</strong> {order.paymentMethod}</p>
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

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Upload Bukti Pembayaran</h2>
            <form onSubmit={handleUploadPayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Bank Tujuan *</label>
                <select
                  required
                  value={paymentForm.bank}
                  onChange={(e) => setPaymentForm({ ...paymentForm, bank: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">Pilih Bank</option>
                  <option value="BCA">BCA</option>
                  <option value="MANDIRI">Mandiri</option>
                  <option value="OVO">OVO</option>
                  <option value="GOPAY">GoPay</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Jumlah Transfer *</label>
                <input
                  type="number"
                  required
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="Masukkan jumlah yang ditransfer"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Bukti Transfer *</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                  {proofPreview ? (
                    <div className="relative inline-block">
                      <img src={proofPreview} alt="Preview" className="w-32 h-32 object-cover rounded-lg" />
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentForm({ ...paymentForm, proofImage: null });
                          setProofPreview('');
                        }}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1"
                      >
                        <XCircle size={16} />
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer">
                      <Upload className="mx-auto h-12 w-12 text-gray-400" />
                      <span className="mt-2 block text-sm text-gray-600">Klik untuk upload</span>
                      <input type="file" accept="image/*" onChange={handlePaymentProofChange} className="hidden" required />
                    </label>
                  )}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={uploading} className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
                  {uploading ? 'Uploading...' : 'Upload Bukti'}
                </button>
                <button type="button" onClick={() => setShowPaymentModal(false)} className="flex-1 bg-gray-300 py-2 rounded-lg hover:bg-gray-400">
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}