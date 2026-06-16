import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { PrismaClient } from '@prisma/client';
import { authOptions } from '@/lib/auth/auth.config';

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const period = searchParams.get('period') || 'weekly'; // daily, weekly, monthly, yearly

    const now = new Date();
    let startDate: Date;
    let groupFormat: any;

    switch (period) {
      case 'daily':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        groupFormat = 'hour';
        break;
      case 'weekly':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        groupFormat = 'day';
        break;
      case 'monthly':
        startDate = new Date(now);
        startDate.setMonth(now.getMonth() - 1);
        groupFormat = 'day';
        break;
      case 'yearly':
        startDate = new Date(now);
        startDate.setFullYear(now.getFullYear() - 1);
        groupFormat = 'month';
        break;
      default:
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        groupFormat = 'day';
    }

    // Ambil data pesanan yang sudah PAID
    const orders = await prisma.order.findMany({
      where: {
        paymentStatus: 'PAID',
        createdAt: {
          gte: startDate,
        },
      },
      select: {
        createdAt: true,
        totalAmount: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Ambil top 5 produk terlaris
    const topProducts = await prisma.orderItem.groupBy({
      by: ['productId'],
      _sum: {
        quantity: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: 5,
    });

    const productDetails = await Promise.all(
      topProducts.map(async (item) => {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
          select: { name: true, price: true },
        });
        return {
          name: product?.name || 'Unknown',
          totalSold: item._sum.quantity || 0,
          revenue: (item._sum.quantity || 0) * (product?.price || 0),
        };
      })
    );

    // Format data untuk grafik
    const salesData = [];
    const revenueData = [];

    if (period === 'daily') {
      // Per jam
      for (let i = 0; i < 24; i++) {
        const hour = i;
        const salesInHour = orders.filter(order => 
          new Date(order.createdAt).getHours() === hour
        );
        salesData.push({
          name: `${hour}:00`,
          penjualan: salesInHour.length,
          pendapatan: salesInHour.reduce((sum, order) => sum + order.totalAmount, 0),
        });
      }
    } else if (period === 'weekly' || period === 'monthly') {
      // Per hari
      const days = period === 'weekly' ? 7 : 30;
      for (let i = 0; i < days; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        const dateStr = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
        const salesOnDay = orders.filter(order => 
          new Date(order.createdAt).toDateString() === date.toDateString()
        );
        salesData.push({
          name: dateStr,
          penjualan: salesOnDay.length,
          pendapatan: salesOnDay.reduce((sum, order) => sum + order.totalAmount, 0),
        });
      }
    } else if (period === 'yearly') {
      // Per bulan
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
      for (let i = 0; i < 12; i++) {
        const monthIndex = (startDate.getMonth() + i) % 12;
        const salesInMonth = orders.filter(order => 
          new Date(order.createdAt).getMonth() === monthIndex
        );
        salesData.push({
          name: months[monthIndex],
          penjualan: salesInMonth.length,
          pendapatan: salesInMonth.reduce((sum, order) => sum + order.totalAmount, 0),
        });
      }
    }

    // Hitung statistik
    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    return NextResponse.json({
      salesData,
      topProducts: productDetails,
      stats: {
        totalOrders,
        totalRevenue,
        averageOrderValue,
      },
    });
  } catch (error) {
    console.error('Chart data error:', error);
    return NextResponse.json({ error: 'Failed to fetch chart data' }, { status: 500 });
  }
}