import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '8');

    // Get products that are most ordered (popular)
    const popularProducts = await prisma.product.findMany({
      where: {
        stock: { gt: 0 },
      },
      include: {
        category: true,
      },
      take: limit,
    });

    // Sort by order item count (most ordered first)
    const productsWithOrderCount = await Promise.all(
      popularProducts.map(async (product) => {
        const orderCount = await prisma.orderItem.count({
          where: { productId: product.id },
        });
        return { ...product, orderCount };
      })
    );

    // Sort by order count descending
    const sorted = productsWithOrderCount.sort((a, b) => b.orderCount - a.orderCount);

    return NextResponse.json({ products: sorted });
  } catch (error) {
    console.error('Popular products error:', error);
    return NextResponse.json({ products: [] });
  }
}