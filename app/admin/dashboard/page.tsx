"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { 
  Package, 
  ShoppingBag, 
  Users, 
  DollarSign, 
  Plus, 
  Eye, 
  FolderPlus, 
  AlertTriangle, 
  FileText,
  TrendingUp
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

interface Stats {
  totalProducts: number;
  totalOrders: number;
  totalUsers: number;
  totalRevenue: number;
}

interface LowStockProduct {
  id: string;
  name: string;
  brand: string;
  price: number;
  stock: number;
  image: string;
  category: { name: string };
}

interface StockAlert {
  lowStockProducts: LowStockProduct[];
  outOfStockProducts: LowStockProduct[];
  lowStockCount: number;
  outOfStockCount: number;
  totalAlertCount: number;
  criticalCount: number;
}

interface ChartData {
  salesData: Array<{ name: string; penjualan: number; pendapatan: number }>;
  topProducts: Array<{ name: string; totalSold: number; revenue: number }>;
  stats: {
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
  };
}

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function AdminDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState<Stats>({
    totalProducts: 0,
    totalOrders: 0,
    totalUsers: 0,
    totalRevenue: 0,
  });
  const [stockAlert, setStockAlert] = useState<StockAlert | null>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [period, setPeriod] = useState('weekly');
  const [loading, setLoading] = useState(true);
  const [showLowStockModal, setShowLowStockModal] = useState(false);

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
      fetchDashboardData();
      fetchStockAlert();
      fetchChartData();
    }
  }, [status, session, router, period]);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, ordersRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/orders?limit=5'),
      ]);
      
      const statsData = await statsRes.json();
      const ordersData = await ordersRes.json();
      
      setStats(statsData);
      setRecentOrders(ordersData.orders || []);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
      toast.error('Gagal memuat data dashboard');
    }
  };

  const fetchStockAlert = async () => {
    try {
      const res = await fetch('/api/admin/low-stock');
      const data = await res.json();
      setStockAlert(data);
      
      if (data.totalAlertCount > 0) {
        if (data.outOfStockCount > 0) {
          toast.error(`⚠️ ${data.outOfStockCount} produk habis! Segera restock.`);
        } else if (data.lowStockCount > 0) {
          toast.error(`⚠️ ${data.lowStockCount} produk stok menipis (kurang dari 5)`);
        }
      }
    } catch (error) {
      console.error('Error fetching stock alert:', error);
    }
  };

  const fetchChartData = async () => {
    try {
      const res = await fetch(`/api/admin/charts?period=${period}`);
      const data = await res.json();
      setChartData(data);
    } catch (error) {
      console.error('Error fetching chart data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statusColors: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    PROCESSING: 'bg-blue-100 text-blue-800',
    SHIPPED: 'bg-purple-100 text-purple-800',
    DELIVERED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-800',
  };

  if (status === 'loading' || loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Safe formatter untuk tooltip
  const formatCurrency = (value: number) => {
    if (value === undefined || value === null) return 'Rp 0';
    return `Rp ${value.toLocaleString('id-ID')}`;
  };

  // Custom label untuk PieChart
  const renderPieLabel = (entry: { name?: string; percent?: number }) => {
    if (!entry.name || entry.percent === undefined) return null;
    return `${entry.name}: ${(entry.percent * 100).toFixed(0)}%`;
  };

  // Data untuk pie chart
  const pieChartData = chartData?.topProducts.map(p => ({ 
    name: p.name, 
    value: p.totalSold 
  })) || [];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <h1 className="text-2xl font-bold mb-8">Dashboard Admin</h1>

        {/* Stock Alert Banner */}
        {stockAlert && stockAlert.totalAlertCount > 0 && (
          <div className={`mb-6 rounded-xl p-4 ${
            stockAlert.outOfStockCount > 0 
              ? 'bg-red-50 border border-red-200' 
              : 'bg-orange-50 border border-orange-200'
          }`}>
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${
                  stockAlert.outOfStockCount > 0 ? 'bg-red-100' : 'bg-orange-100'
                }`}>
                  <AlertTriangle size={24} className={stockAlert.outOfStockCount > 0 ? 'text-red-600' : 'text-orange-600'} />
                </div>
                <div>
                  <h3 className={`font-semibold ${
                    stockAlert.outOfStockCount > 0 ? 'text-red-700' : 'text-orange-700'
                  }`}>
                    ⚠️ Perhatian! Ada masalah dengan stok produk
                  </h3>
                  <p className="text-sm text-gray-600">
                    {stockAlert.outOfStockCount > 0 && (
                      <span className="font-semibold text-red-600">{stockAlert.outOfStockCount} produk habis</span>
                    )}
                    {stockAlert.outOfStockCount > 0 && stockAlert.lowStockCount > 0 && ' dan '}
                    {stockAlert.lowStockCount > 0 && (
                      <span className="font-semibold text-orange-600">{stockAlert.lowStockCount} produk stok menipis</span>
                    )}
                    . Segera lakukan restock!
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowLowStockModal(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
              >
                <Eye size={18} />
                Lihat Detail
              </button>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Produk</p>
                <p className="text-2xl font-bold">{stats.totalProducts}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                <Package size={24} className="text-blue-600" />
              </div>
            </div>
            <Link href="/admin/products" className="text-blue-600 text-sm mt-3 inline-block hover:underline">
              Kelola Produk →
            </Link>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Pesanan</p>
                <p className="text-2xl font-bold">{stats.totalOrders}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <ShoppingBag size={24} className="text-green-600" />
              </div>
            </div>
            <Link href="/admin/orders" className="text-blue-600 text-sm mt-3 inline-block hover:underline">
              Kelola Pesanan →
            </Link>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total User</p>
                <p className="text-2xl font-bold">{stats.totalUsers}</p>
              </div>
              <div className="bg-purple-100 p-3 rounded-full">
                <Users size={24} className="text-purple-600" />
              </div>
            </div>
            <Link href="/admin/users" className="text-blue-600 text-sm mt-3 inline-block hover:underline">
              Lihat User →
            </Link>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Revenue</p>
                <p className="text-2xl font-bold text-green-600">
                  Rp {stats.totalRevenue.toLocaleString('id-ID')}
                </p>
              </div>
              <div className="bg-yellow-100 p-3 rounded-full">
                <DollarSign size={24} className="text-yellow-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Chart Period Filter */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <TrendingUp size={20} className="text-blue-600" />
              <span className="font-semibold">Grafik Penjualan</span>
            </div>
            <div className="flex gap-2">
              {['daily', 'weekly', 'monthly', 'yearly'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                    period === p
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {p === 'daily' ? 'Hari Ini' :
                   p === 'weekly' ? 'Minggu Ini' :
                   p === 'monthly' ? 'Bulan Ini' : 'Tahun Ini'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        {chartData && chartData.salesData && chartData.salesData.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Grafik Penjualan */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-4">📊 Jumlah Penjualan</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData.salesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value) => `${value} pesanan`} />
                  <Legend />
                  <Bar dataKey="penjualan" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Jumlah Pesanan" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Grafik Pendapatan */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold mb-4">💰 Pendapatan (Revenue)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData.salesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value: any) => {
  if (typeof value === 'number') return formatCurrency(value);
  return value;
}} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="pendapatan"
                    stroke="#10B981"
                    strokeWidth={2}
                    dot={{ fill: "#10B981", r: 4 }}
                    name="Pendapatan"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Stats Summary Cards */}
        {chartData && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
              <p className="text-sm opacity-90">Total Pesanan</p>
              <p className="text-3xl font-bold">{chartData.stats.totalOrders}</p>
              <p className="text-xs opacity-75 mt-2">periode ini</p>
            </div>
            <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white">
              <p className="text-sm opacity-90">Total Pendapatan</p>
              <p className="text-3xl font-bold">Rp {chartData.stats.totalRevenue.toLocaleString('id-ID')}</p>
              <p className="text-xs opacity-75 mt-2">periode ini</p>
            </div>
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
              <p className="text-sm opacity-90">Rata-rata per Pesanan</p>
              <p className="text-3xl font-bold">Rp {Math.round(chartData.stats.averageOrderValue).toLocaleString('id-ID')}</p>
              <p className="text-xs opacity-75 mt-2">average order value</p>
            </div>
          </div>
        )}

        {/* Top Products Chart */}
        {chartData && chartData.topProducts && chartData.topProducts.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
            <h3 className="text-lg font-semibold mb-4">🏆 Top 5 Produk Terlaris</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData.topProducts} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={120} />
                    <Tooltip formatter={(value) => `${value} terjual`} />
                    <Legend />
                    <Bar dataKey="totalSold" fill="#F59E0B" radius={[0, 4, 4, 0]} name="Terjual" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={renderPieLabel}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieChartData.map((_entry: { name: string; value: number }, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${value} terjual`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions & Menu */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">⚡ Aksi Cepat</h2>
            <div className="space-y-3">
              <Link href="/admin/products/new" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 p-2 hover:bg-blue-50 rounded-lg transition">
                <Plus size={18} /> Tambah Produk Baru
              </Link>
              <Link href="/admin/categories" className="flex items-center gap-2 text-blue-600 hover:text-blue-700 p-2 hover:bg-blue-50 rounded-lg transition">
                <FolderPlus size={18} /> Kelola Kategori
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">📋 Menu Admin</h2>
            <div className="grid grid-cols-3 gap-3">
              <Link href="/admin/products" className="bg-gray-50 p-3 rounded-lg text-center hover:bg-gray-100 transition">
                <Package size={20} className="mx-auto mb-1 text-blue-600" />
                <span className="text-xs">Produk</span>
              </Link>
              <Link href="/admin/categories" className="bg-gray-50 p-3 rounded-lg text-center hover:bg-gray-100 transition">
                <FolderPlus size={20} className="mx-auto mb-1 text-green-600" />
                <span className="text-xs">Kategori</span>
              </Link>
              <Link href="/admin/orders" className="bg-gray-50 p-3 rounded-lg text-center hover:bg-gray-100 transition">
                <ShoppingBag size={20} className="mx-auto mb-1 text-purple-600" />
                <span className="text-xs">Pesanan</span>
              </Link>
              <Link href="/admin/users" className="bg-gray-50 p-3 rounded-lg text-center hover:bg-gray-100 transition">
                <Users size={20} className="mx-auto mb-1 text-orange-600" />
                <span className="text-xs">Users</span>
              </Link>
              <Link href="/admin/blog" className="bg-gray-50 p-3 rounded-lg text-center hover:bg-gray-100 transition">
                <FileText size={20} className="mx-auto mb-1 text-indigo-600" />
                <span className="text-xs">Blog</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b">
            <h2 className="text-lg font-semibold">📦 Pesanan Terbaru</h2>
          </div>
          {recentOrders.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Belum ada pesanan
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4 text-sm font-mono">{order.orderNumber}</td>
                      <td className="px-6 py-4 text-sm">{order.user?.name || '-'}</td>
                      <td className="px-6 py-4 text-sm font-semibold">Rp {order.totalAmount?.toLocaleString('id-ID') || 0}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs rounded-full ${statusColors[order.orderStatus] || 'bg-gray-100'}`}>
                          {order.orderStatus || 'PENDING'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Link href={`/admin/orders/${order.id}`} className="text-blue-600 hover:text-blue-800">
                          <Eye size={18} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal Low Stock Products */}
      {showLowStockModal && stockAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[80vh] overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-red-50">
              <div className="flex items-center gap-2">
                <AlertTriangle size={24} className="text-red-600" />
                <h2 className="text-xl font-bold text-red-700">Peringatan Stok Produk</h2>
              </div>
              <button onClick={() => setShowLowStockModal(false)} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {/* Out of Stock */}
              {stockAlert.outOfStockProducts.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-semibold text-red-600 mb-3 flex items-center gap-2">
                    <span className="bg-red-100 px-2 py-0.5 rounded-full text-sm">HABIS</span>
                    {stockAlert.outOfStockProducts.length} produk stok habis
                  </h3>
                  <div className="space-y-2">
                    {stockAlert.outOfStockProducts.map((product) => (
                      <div key={product.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={product.image} alt={product.name} className="w-10 h-10 object-cover rounded" />
                          ) : (
                            <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center">📦</div>
                          )}
                          <div>
                            <p className="font-semibold">{product.name}</p>
                            <p className="text-sm text-gray-500">{product.brand} - {product.category?.name}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="px-2 py-1 bg-red-500 text-white text-xs rounded-full">Stok: {product.stock}</span>
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="ml-2 text-blue-600 text-sm hover:underline"
                          >
                            Edit Stok →
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Low Stock */}
              {stockAlert.lowStockProducts.length > 0 && (
                <div>
                  <h3 className="font-semibold text-orange-600 mb-3 flex items-center gap-2">
                    <span className="bg-orange-100 px-2 py-0.5 rounded-full text-sm">MENIPIS</span>
                    {stockAlert.lowStockProducts.length} produk stok menipis (kurang dari 5)
                  </h3>
                  <div className="space-y-2">
                    {stockAlert.lowStockProducts.map((product) => (
                      <div key={product.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-200">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={product.image} alt={product.name} className="w-10 h-10 object-cover rounded" />
                          ) : (
                            <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center">📦</div>
                          )}
                          <div>
                            <p className="font-semibold">{product.name}</p>
                            <p className="text-sm text-gray-500">{product.brand} - {product.category?.name}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="px-2 py-1 bg-orange-500 text-white text-xs rounded-full">
                            Stok: {product.stock}
                          </span>
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="ml-2 text-blue-600 text-sm hover:underline"
                          >
                            Edit Stok →
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t bg-gray-50 flex justify-end gap-3">
              <Link
                href="/admin/products"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                Kelola Semua Produk
              </Link>
              <button
                onClick={() => setShowLowStockModal(false)}
                className="px-4 py-2 bg-gray-300 rounded-lg hover:bg-gray-400 transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}