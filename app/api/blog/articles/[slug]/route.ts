import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { PrismaClient } from '@prisma/client';
import { writeFile, unlink, mkdir } from 'fs/promises';
import path from 'path';
import { authOptions } from '@/lib/auth/auth.config';

const prisma = new PrismaClient();

// GET single article (public)
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  try {
    const article = await prisma.blogArticle.findUnique({
      where: { slug: params.slug },
      include: { category: true },
    });

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    // Increment views
    await prisma.blogArticle.update({
      where: { id: article.id },
      data: { views: { increment: 1 } },
    });

    // Get related articles (same category)
    const relatedArticles = await prisma.blogArticle.findMany({
      where: {
        categoryId: article.categoryId,
        id: { not: article.id },
        isPublished: true,
      },
      take: 3,
      select: {
        id: true,
        title: true,
        slug: true,
        image: true,
        publishedAt: true,
      },
    });

    return NextResponse.json({ article, relatedArticles });
  } catch (error) {
    console.error('Get article error:', error);
    return NextResponse.json({ error: 'Failed to fetch article' }, { status: 500 });
  }
}

// PUT update article (admin only)
export async function PUT(req: Request, { params }: { params: { slug: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const existingArticle = await prisma.blogArticle.findUnique({
      where: { slug: params.slug },
    });

    if (!existingArticle) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    const formData = await req.formData();
    const title = formData.get('title') as string;
    const content = formData.get('content') as string;
    const excerpt = formData.get('excerpt') as string;
    const categoryId = formData.get('categoryId') as string;
    const author = formData.get('author') as string;
    const isPublished = formData.get('isPublished') === 'true';
    const image = formData.get('image') as File | null;

    let imagePath = existingArticle.image;
    
    if (image && image.size > 0) {
      // Hapus gambar lama
      if (existingArticle.image) {
        const oldPath = path.join(process.cwd(), 'public', existingArticle.image);
        try {
          await unlink(oldPath);
        } catch (e) {}
      }
      
      // Upload gambar baru
      const bytes = await image.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const filename = `blog-${Date.now()}-${image.name}`;
      const uploadDir = path.join(process.cwd(), 'public/uploads/blog');
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, filename), buffer);
      imagePath = `/uploads/blog/${filename}`;
    }

    const newSlug = title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '') + '-' + Date.now();

    const article = await prisma.blogArticle.update({
      where: { id: existingArticle.id },
      data: {
        title,
        slug: newSlug,
        content,
        excerpt,
        image: imagePath,
        author,
        categoryId,
        isPublished,
        publishedAt: isPublished && !existingArticle.publishedAt ? new Date() : existingArticle.publishedAt,
      },
    });

    return NextResponse.json({ article });
  } catch (error) {
    console.error('Update article error:', error);
    return NextResponse.json({ error: 'Failed to update article' }, { status: 500 });
  }
}

// DELETE article (admin only)
export async function DELETE(req: Request, { params }: { params: { slug: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const article = await prisma.blogArticle.findUnique({
      where: { slug: params.slug },
    });

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    // Hapus gambar
    if (article.image) {
      const imagePath = path.join(process.cwd(), 'public', article.image);
      try {
        await unlink(imagePath);
      } catch (e) {}
    }

    await prisma.blogArticle.delete({
      where: { id: article.id },
    });

    return NextResponse.json({ message: 'Article deleted' });
  } catch (error) {
    console.error('Delete article error:', error);
    return NextResponse.json({ error: 'Failed to delete article' }, { status: 500 });
  }
}