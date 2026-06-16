import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { PrismaClient } from '@prisma/client';
import { authOptions } from '@/lib/auth/auth.config';

const prisma = new PrismaClient();

// GET all categories (public)
export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      include: {
        products: {
          select: { id: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    
    // Format response dengan count products
    const formattedCategories = categories.map(cat => ({
      ...cat,
      _count: { products: cat.products.length },
    }));
    
    return NextResponse.json(formattedCategories);
  } catch (error) {
    console.error('GET categories error:', error);
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
  }
}

// POST create category (admin only)
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || session.user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, description } = await req.json();
    
    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const category = await prisma.category.create({
      data: { name, description },
    });
    
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error('POST category error:', error);
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 });
  }
}