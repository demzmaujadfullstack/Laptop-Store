"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Plus, Edit, Trash2, Package, AlertTriangle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import BackButton from '@/components/BackButton';

interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  stock: number;
  image: string;
  category: { name: string };
}

export default function AdminProducts() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }
    
    if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      toast.error('Akses ditolak. Hanya untuk admin.');
      router.push('/');
      return;
    }
    
    if (status === 'authenticated') {
      fetchProducts();
    }
  }, [status, session, router, search, stockFilter]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      let url = `/api/products?search=${search}&limit=100`;
      if (stockFilter === 'low') {
        url += '&stock=low';
      } else if (stockFilter === 'out') {
        url += '&stock=out';
      } else if (stockFilter === 'available') {
        url += '&stock=available';
      }
      
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Gagal memuat produk');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus produk "${name}"?`)) return;
    
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Produk dihapus');
        fetchProducts();
      } else {
        toast.error('Gagal menghapus');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
    }
  };

  const getStockBadge = (stock: number) => {
    if (stock === 0) {
      return { text: 'Habis', color: 'bg-red-500 text-white', icon: <AlertTriangle size={12} className="inline mr-1" /> };
    } else if (stock < 5) {
      return { text: 'Menipis', color: 'bg-orange-500 text-white', icon: <AlertTriangle size={12} className="inline mr-1" /> };
    } else {
      return { text: 'Tersedia', color: 'bg-green-500 text-white', icon: <CheckCircle size={12} className="inline mr-1" /> };
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
            <BackButton defaultUrl="/admin/dashboard" />
        <h1 className="text-2xl font-bold">Manajemen Produk</h1>
        <Link href="/admin/products/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700">
          <Plus size={20} /> Tambah Produk
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-4 border-b flex flex-wrap gap-4">
          <input
            type="text"
            placeholder="Cari produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[200px] px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Semua Stok</option>
            <option value="low">⚠️ Stok Menipis (&lt;5)</option>
            <option value="out">❌ Stok Habis (0)</option>
            <option value="available">✅ Tersedia (&gt;5)</option>
          </select>
          
          <button
            onClick={() => {
              setSearch('');
              setStockFilter('');
            }}
            className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition"
          >
            Reset Filter
          </button>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-12">
            <Package size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-500">Belum ada produk</p>
            <Link href="/admin/products/new" className="text-blue-600 mt-2 inline-block">
              Tambah produk pertama →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Gambar</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nama</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Brand</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Kategori</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Harga</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stok</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {products.map((product) => {
                  const stockBadge = getStockBadge(product.stock);
                  return (
                    <tr key={product.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4">
                        {product.image ? (
                          <img src={product.image} alt={product.name} className="w-10 h-10 object-cover rounded" />
                        ) : (
                          <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center">
                            <Package size={16} className="text-gray-400" />
                          </div>
                        )}
                       </td>
                      <td className="px-6 py-4 text-sm font-medium">{product.name}</td>
                      <td className="px-6 py-4 text-sm">{product.brand}</td>
                      <td className="px-6 py-4 text-sm">{product.category?.name || '-'}</td>
                      <td className="px-6 py-4 text-sm">Rp {product.price.toLocaleString('id-ID')}</td>
                      <td className="px-6 py-4 text-sm font-semibold">{product.stock}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${stockBadge.color}`}>
                          {stockBadge.icon} {stockBadge.text}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <Link href={`/admin/products/${product.id}`} className="text-blue-600 hover:text-blue-800">
                            <Edit size={18} />
                          </Link>
                          <button onClick={() => handleDelete(product.id, product.name)} className="text-red-600 hover:text-red-800">
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}