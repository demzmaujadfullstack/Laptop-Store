import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { writeFile, unlink } from 'fs/promises';
import path from 'path';

const prisma = new PrismaClient();

// GET single product
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: { category: true },
    });
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch product' }, { status: 500 });
  }
}

// PUT update product
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const formData = await req.formData();
    const name = formData.get('name') as string;
    const brand = formData.get('brand') as string;
    const price = parseInt(formData.get('price') as string);
    const stock = parseInt(formData.get('stock') as string);
    const description = formData.get('description') as string;
    const categoryId = formData.get('categoryId') as string;
    const image = formData.get('image') as File | null;

    const existingProduct = await prisma.product.findUnique({
      where: { id: params.id },
    });

    let imagePath = existingProduct?.image || '';
    
    if (image && image.size > 0) {
      // Hapus gambar lama
      if (existingProduct?.image) {
        const oldPath = path.join(process.cwd(), 'public', existingProduct.image);
        try {
          await unlink(oldPath);
        } catch (e) {}
      }
      
      // Upload gambar baru
      const bytes = await image.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const filename = `${Date.now()}-${image.name}`;
      const uploadDir = path.join(process.cwd(), 'public/uploads/products');
      await writeFile(path.join(uploadDir, filename), buffer);
      imagePath = `/uploads/products/${filename}`;
    }

    const product = await prisma.product.update({
      where: { id: params.id },
      data: {
        name,
        brand,
        price,
        stock,
        description,
        categoryId,
        image: imagePath,
      },
    });

    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

// DELETE product
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: params.id },
    });
    
    if (product?.image) {
      const imagePath = path.join(process.cwd(), 'public', product.image);
      try {
        await unlink(imagePath);
      } catch (e) {}
    }
    
    await prisma.product.delete({
      where: { id: params.id },
    });
    
    return NextResponse.json({ message: 'Product deleted' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}