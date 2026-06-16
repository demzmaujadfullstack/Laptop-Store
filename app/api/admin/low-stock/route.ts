import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { PrismaClient } from '@prisma/client';
import { authOptions } from '@/lib/auth/auth.config';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || session.user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Produk dengan stok kurang dari 5
    const lowStockProducts = await prisma.product.findMany({
      where: {
        stock: {
          lt: 5,
        },
      },
      include: {
        category: true,
      },
      orderBy: {
        stock: 'asc',
      },
    });

    // Produk dengan stok habis (0)
    const outOfStockProducts = await prisma.product.findMany({
      where: {
        stock: 0,
      },
      include: {
        category: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    // Total produk dengan stok menipis
    const lowStockCount = lowStockProducts.length;
    const outOfStockCount = outOfStockProducts.length;
    const totalAlertCount = lowStockCount + outOfStockCount;

    // Cek apakah ada stok yang sangat kritis (stok 1)
    const criticalStock = lowStockProducts.filter(p => p.stock === 1);

    return NextResponse.json({
      lowStockProducts,
      outOfStockProducts,
      lowStockCount,
      outOfStockCount,
      totalAlertCount,
      criticalCount: criticalStock.length,
    });
  } catch (error) {
    console.error('Low stock error:', error);
    return NextResponse.json({ error: 'Failed to fetch low stock data' }, { status: 500 });
  }
}