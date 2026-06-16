import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const categoryId = searchParams.get('categoryId');
    const limit = parseInt(searchParams.get('limit') || '12');
    const page = parseInt(searchParams.get('page') || '1');
    const sortBy = searchParams.get('sort') || 'newest';
    const stockFilter = searchParams.get('stock') || '';
    const skip = (page - 1) * limit;

    const where: any = {};
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { brand: { contains: search, mode: 'insensitive' } },
      ];
    }
    
    if (categoryId && categoryId !== '') {
      where.categoryId = categoryId;
    }

    // Filter stok untuk admin
    if (stockFilter === 'low') {
      where.stock = { lt: 5, gt: 0 };
    } else if (stockFilter === 'out') {
      where.stock = 0;
    } else if (stockFilter === 'available') {
      where.stock = { gt: 5 };
    }

    // Sorting
    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'price_asc') {
      orderBy = { price: 'asc' };
    } else if (sortBy === 'price_desc') {
      orderBy = { price: 'desc' };
    } else if (sortBy === 'newest') {
      orderBy = { createdAt: 'desc' };
    } else if (sortBy === 'popular') {
      orderBy = { orderItems: { _count: 'desc' } };
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { 
          category: true 
        },
        skip,
        take: limit,
        orderBy,
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      products,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('GET products error:', error);
    return NextResponse.json({ 
      products: [], 
      total: 0, 
      error: 'Failed to fetch products' 
    }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const name = formData.get('name') as string;
    const brand = formData.get('brand') as string;
    const price = parseInt(formData.get('price') as string);
    const stock = parseInt(formData.get('stock') as string);
    const description = formData.get('description') as string;
    const categoryId = formData.get('categoryId') as string;
    const image = formData.get('image') as File;

    if (!name || !brand || !price || !categoryId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    let imagePath = '';
    if (image) {
      const bytes = await image.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const filename = `${Date.now()}-${image.name}`;
      const { writeFile, mkdir } = await import('fs/promises');
      const path = await import('path');
      const uploadDir = path.join(process.cwd(), 'public/uploads/products');
      
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, filename), buffer);
      imagePath = `/uploads/products/${filename}`;
    }

    const product = await prisma.product.create({
      data: {
        name,
        brand,
        price,
        stock: stock || 0,
        description: description || '',
        categoryId,
        image: imagePath,
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error('POST product error:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}