"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Plus, Edit, Trash2, Eye, FileText, Calendar, User, FolderOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import BackButton from '@/components/BackButton';

interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  author: string;
  views: number;
  isPublished: boolean;
  publishedAt: string;
  category: { name: string };
}

export default function AdminBlog() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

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
      fetchArticles();
    }
  }, [status, session, router, search]);

  const fetchArticles = async () => {
    setLoading(true);
    try {
      const url = search ? `/api/blog/articles?search=${search}&limit=100` : '/api/blog/articles?limit=100';
      const res = await fetch(url);
      const data = await res.json();
      setArticles(data.articles || []);
    } catch (error) {
      toast.error('Gagal memuat artikel');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Hapus artikel "${title}"?`)) return;
    
    try {
      const article = articles.find(a => a.id === id);
      if (article) {
        const res = await fetch(`/api/blog/articles/${article.slug}`, { method: 'DELETE' });
        if (res.ok) {
          toast.success('Artikel dihapus');
          fetchArticles();
        } else {
          toast.error('Gagal menghapus');
        }
      }
    } catch (error) {
      toast.error('Terjadi kesalahan');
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

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="flex items-center gap-4 mb-6">
          <BackButton defaultUrl="/admin/dashboard" />
          <h1 className="text-2xl font-bold">Manajemen Blog</h1>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b flex flex-wrap justify-between items-center gap-4">
            <input
              type="text"
              placeholder="Cari artikel..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 min-w-[200px] px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-2">
              <Link
                href="/admin/blog/categories"
                className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-green-700"
              >
                <FolderOpen size={20} /> Kelola Kategori
              </Link>
              <Link
                href="/admin/blog/new"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
              >
                <Plus size={20} /> Buat Artikel Baru
              </Link>
            </div>
          </div>

          {articles.length === 0 ? (
            <div className="text-center py-12">
              <FileText size={48} className="mx-auto text-gray-400 mb-3" />
              <p className="text-gray-500">Belum ada artikel</p>
              <Link href="/admin/blog/new" className="text-blue-600 mt-2 inline-block">
                Buat artikel pertama →
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Judul</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Kategori</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Penulis</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tanggal</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Views</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {articles.map((article) => (
                    <tr key={article.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4">
                        <p className="font-medium">{article.title}</p>
                        <p className="text-xs text-gray-500 line-clamp-1">{article.excerpt}</p>
                       </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 bg-blue-100 text-blue-600 text-xs rounded">
                          {article.category?.name}
                        </span>
                       </td>
                      <td className="px-6 py-4 text-sm">{article.author}</td>
                      <td className="px-6 py-4 text-sm">{formatDate(article.publishedAt)}</td>
                      <td className="px-6 py-4 text-sm">{article.views}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          article.isPublished ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {article.isPublished ? 'Published' : 'Draft'}
                        </span>
                       </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <Link href={`/blog/${article.slug}`} target="_blank" className="text-gray-500 hover:text-blue-600">
                            <Eye size={18} />
                          </Link>
                          <Link href={`/admin/blog/${article.id}`} className="text-blue-600 hover:text-blue-800">
                            <Edit size={18} />
                          </Link>
                          <button onClick={() => handleDelete(article.id, article.title)} className="text-red-600 hover:text-red-800">
                            <Trash2 size={18} />
                          </button>
                        </div>
                       </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}