import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { PrismaClient } from '@prisma/client';
import { authOptions } from '@/lib/auth/auth.config';

const prisma = new PrismaClient();

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { status, note } = await req.json();

    const paymentConfirmation = await prisma.paymentConfirmation.update({
      where: { id: params.id },
      data: {
        status,
        adminNote: note,
        confirmedAt: status === 'CONFIRMED' ? new Date() : undefined,
      },
    });

    // Update order payment status
    const order = await prisma.order.findUnique({
      where: { id: paymentConfirmation.orderId },
    });

    if (order && status === 'CONFIRMED') {
      await prisma.order.update({
        where: { id: paymentConfirmation.orderId },
        data: { paymentStatus: 'PAID' },
      });
    } else if (order && status === 'REJECTED') {
      await prisma.order.update({
        where: { id: paymentConfirmation.orderId },
        data: { paymentStatus: 'FAILED' },
      });
    }

    return NextResponse.json({ paymentConfirmation });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update payment' }, { status: 500 });
  }
}