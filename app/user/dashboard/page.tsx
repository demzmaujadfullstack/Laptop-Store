"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { User, MapPin, Package, LogOut, Edit2, Camera } from 'lucide-react';
import toast from 'react-hot-toast';
import BackButton from '@/components/BackButton';

interface UserProfile {
  name: string;
  email: string;
  phone: string;
  bio: string;
  profileImage: string;
}

export default function UserDashboard() {
  const { data: session, update } = useSession();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    bio: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');

  useEffect(() => {
    if (!session) {
      router.push('/login');
      return;
    }
    fetchProfile();
  }, [session]);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/user/profile');
      const data = await res.json();
      setProfile(data.user);
      setFormData({
        name: data.user.name,
        phone: data.user.phone || '',
        bio: data.user.bio || '',
      });
      if (data.user.profileImage) {
        setImagePreview(data.user.profileImage);
      }
    } catch (error) {
      toast.error('Gagal memuat profil');
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const formDataToSend = new FormData();
    formDataToSend.append('name', formData.name);
    formDataToSend.append('phone', formData.phone);
    formDataToSend.append('bio', formData.bio);
    if (imageFile) {
      formDataToSend.append('profileImage', imageFile);
    }

    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        body: formDataToSend,
      });

      if (res.ok) {
        toast.success('Profil berhasil diupdate');
        setEditing(false);
        fetchProfile();
        await update();
      } else {
        toast.error('Gagal update profil');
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

  return (
    <div className="container mx-auto px-4 py-8">
      <BackButton defaultUrl="/" />
      <h1 className="text-2xl font-bold mb-6">Dashboard User</h1>

      <div className="grid md:grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="md:col-span-1">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-center mb-4">
              <div className="relative inline-block">
                {imagePreview ? (
                  <img src={imagePreview} alt="Profile" className="w-24 h-24 rounded-full object-cover mx-auto" />
                ) : (
                  <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto">
                    <User size={40} className="text-gray-400" />
                  </div>
                )}
              </div>
              <h2 className="font-semibold mt-2">{profile?.name}</h2>
              <p className="text-sm text-gray-500">{profile?.email}</p>
            </div>
            <div className="border-t pt-4 space-y-2">
              <Link href="/user/dashboard" className="flex items-center gap-2 p-2 bg-blue-50 text-blue-600 rounded-lg">
                <User size={18} /> Profil Saya
              </Link>
              <Link href="/user/addresses" className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded-lg">
                <MapPin size={18} /> Alamat Saya
              </Link>
              <Link href="/user/orders" className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded-lg">
                <Package size={18} /> Riwayat Pesanan
              </Link>
            </div>
          </div>
        </div>

        {/* Main Content - Profile */}
        <div className="md:col-span-3">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Profil Saya</h2>
              {!editing && (
                <button onClick={() => setEditing(true)} className="text-blue-600 flex items-center gap-1">
                  <Edit2 size={16} /> Edit Profil
                </button>
              )}
            </div>

            {editing ? (
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="text-center mb-4">
                  <div className="relative inline-block">
                    <img src={imagePreview || '/default-avatar.png'} alt="Profile" className="w-32 h-32 rounded-full object-cover" />
                    <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-1 rounded-full cursor-pointer">
                      <Camera size={16} />
                      <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">No. HP</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Bio</label>
                  <textarea
                    rows={3}
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="Ceritakan tentang dirimu..."
                  />
                </div>
                <div className="flex gap-3">
                  <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                    Simpan Perubahan
                  </button>
                  <button type="button" onClick={() => setEditing(false)} className="bg-gray-300 px-4 py-2 rounded-lg hover:bg-gray-400">
                    Batal
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="flex border-b pb-2">
                  <span className="w-32 text-gray-500">Nama</span>
                  <span className="flex-1">{profile?.name}</span>
                </div>
                <div className="flex border-b pb-2">
                  <span className="w-32 text-gray-500">Email</span>
                  <span className="flex-1">{profile?.email}</span>
                </div>
                <div className="flex border-b pb-2">
                  <span className="w-32 text-gray-500">No. HP</span>
                  <span className="flex-1">{profile?.phone || '-'}</span>
                </div>
                <div className="flex border-b pb-2">
                  <span className="w-32 text-gray-500">Bio</span>
                  <span className="flex-1">{profile?.bio || '-'}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}