import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { PrismaClient } from '@prisma/client';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { authOptions } from '@/lib/auth/auth.config';

const prisma = new PrismaClient();

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const bank = formData.get('bank') as string;
    const amount = parseInt(formData.get('amount') as string);
    const proofImage = formData.get('proofImage') as File;

    // Check order belongs to user
    const order = await prisma.order.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Upload image
    let imagePath = '';
    if (proofImage) {
      const bytes = await proofImage.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const filename = `payment-${Date.now()}-${proofImage.name}`;
      const uploadDir = path.join(process.cwd(), 'public/uploads/payments');
      
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, filename), buffer);
      imagePath = `/uploads/payments/${filename}`;
    }

    const paymentConfirmation = await prisma.paymentConfirmation.create({
      data: {
        orderId: params.id,
        bank,
        amount,
        proofImage: imagePath,
        status: 'PENDING',
      },
    });

    // Update order payment status to PENDING (waiting for admin confirmation)
    await prisma.order.update({
      where: { id: params.id },
      data: { paymentStatus: 'PENDING', paymentProof: imagePath },
    });

    return NextResponse.json({ paymentConfirmation }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to upload payment proof' }, { status: 500 });
  }
}