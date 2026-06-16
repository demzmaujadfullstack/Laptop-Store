"use client";

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { MapPin, Plus, Edit2, Trash2, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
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

export default function UserAddresses() {
  const { data: session } = useSession();
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [formData, setFormData] = useState({
    recipientName: '',
    phone: '',
    addressLine: '',
    city: '',
    province: '',
    postalCode: '',
    isDefault: false,
  });

  useEffect(() => {
    if (!session) {
      router.push('/login');
      return;
    }
    fetchAddresses();
  }, [session]);

  const fetchAddresses = async () => {
    try {
      const res = await fetch('/api/user/addresses');
      const data = await res.json();
      setAddresses(data.addresses || []);
    } catch (error) {
      toast.error('Gagal memuat alamat');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const url = editingAddress ? '/api/user/addresses' : '/api/user/addresses';
    const method = editingAddress ? 'PUT' : 'POST';
    const body = editingAddress ? { ...formData, id: editingAddress.id } : formData;

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast.success(editingAddress ? 'Alamat diupdate' : 'Alamat ditambahkan');
        setShowModal(false);
        setEditingAddress(null);
        setFormData({
          recipientName: '',
          phone: '',
          addressLine: '',
          city: '',
          province: '',
          postalCode: '',
          isDefault: false,
        });
        fetchAddresses();
      } else {
        toast.error('Gagal menyimpan alamat');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus alamat ini?')) return;
    
    try {
      const res = await fetch(`/api/user/addresses?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Alamat dihapus');
        fetchAddresses();
      } else {
        toast.error('Gagal menghapus');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    }
  };

  const handleSetDefault = async (id: string) => {
    const address = addresses.find(a => a.id === id);
    if (!address) return;
    
    try {
      const res = await fetch('/api/user/addresses', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...address, isDefault: true, id }),
      });

      if (res.ok) {
        toast.success('Alamat default diupdate');
        fetchAddresses();
      } else {
        toast.error('Gagal update default');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    }
  };

  const openEditModal = (address: Address) => {
    setEditingAddress(address);
    setFormData({
      recipientName: address.recipientName,
      phone: address.phone,
      addressLine: address.addressLine,
      city: address.city,
      province: address.province,
      postalCode: address.postalCode,
      isDefault: address.isDefault,
    });
    setShowModal(true);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
          <BackButton defaultUrl="/user/dashboard" />
        <h1 className="text-2xl font-bold">Alamat Saya</h1>
        <button
          onClick={() => {
            setEditingAddress(null);
            setFormData({
              recipientName: '',
              phone: '',
              addressLine: '',
              city: '',
              province: '',
              postalCode: '',
              isDefault: addresses.length === 0,
            });
            setShowModal(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <Plus size={20} /> Tambah Alamat
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {addresses.map((address) => (
          <div key={address.id} className="bg-white rounded-lg shadow p-4 border relative">
            {address.isDefault && (
              <span className="absolute top-2 right-2 bg-green-100 text-green-700 text-xs px-2 py-1 rounded">
                Default
              </span>
            )}
            <div className="pr-20">
              <h3 className="font-semibold text-lg">{address.recipientName}</h3>
              <p className="text-gray-600 text-sm">{address.phone}</p>
              <p className="text-gray-600 text-sm mt-2">{address.addressLine}</p>
              <p className="text-gray-600 text-sm">
                {address.city}, {address.province} - {address.postalCode}
              </p>
            </div>
            <div className="flex gap-2 mt-3 pt-3 border-t">
              <button onClick={() => openEditModal(address)} className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1">
                <Edit2 size={14} /> Edit
              </button>
              {!address.isDefault && (
                <>
                  <button onClick={() => handleSetDefault(address.id)} className="text-green-600 hover:text-green-800 text-sm flex items-center gap-1">
                    <Check size={14} /> Set Default
                  </button>
                  <button onClick={() => handleDelete(address.id)} className="text-red-600 hover:text-red-800 text-sm flex items-center gap-1">
                    <Trash2 size={14} /> Hapus
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {addresses.length === 0 && (
        <div className="text-center py-12">
          <MapPin size={48} className="mx-auto text-gray-400 mb-3" />
          <p className="text-gray-500">Belum ada alamat</p>
          <p className="text-sm text-gray-400">Tambah alamat untuk memudahkan pengiriman</p>
        </div>
      )}

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">
                {editingAddress ? 'Edit Alamat' : 'Tambah Alamat'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nama Penerima *</label>
                <input
                  type="text"
                  required
                  value={formData.recipientName}
                  onChange={(e) => setFormData({ ...formData, recipientName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">No. HP *</label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Alamat Lengkap *</label>
                <textarea
                  required
                  rows={2}
                  value={formData.addressLine}
                  onChange={(e) => setFormData({ ...formData, addressLine: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Kota *</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Provinsi *</label>
                  <input
                    type="text"
                    required
                    value={formData.province}
                    onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Kode Pos *</label>
                <input
                  type="text"
                  required
                  value={formData.postalCode}
                  onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isDefault}
                  onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">Jadikan alamat default</span>
              </label>
              
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700">
                  Simpan
                </button>
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-gray-300 py-2 rounded-lg hover:bg-gray-400">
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