import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isDatabaseReachable } from '@/lib/db-health';
import { getCustomerSessionUser } from '@/lib/customerAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    if (!(await isDatabaseReachable())) {
      return NextResponse.json({
        success: true,
        authenticated: false,
        dbConnected: false,
        data: null,
      });
    }

    const sessionCustomer = await getCustomerSessionUser(req);
    if (!sessionCustomer) {
      return NextResponse.json({
        success: true,
        authenticated: false,
        dbConnected: true,
        data: null,
      });
    }

    const fullCustomer = await prisma.customer.findUnique({
      where: { id: sessionCustomer.id },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        segment: true,
        loyaltyPoints: true,
        totalSpent: true,
        orderCount: true,
        createdAt: true,
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            orderCode: true,
            fulfillmentType: true,
            totalAmount: true,
            paymentMethod: true,
            paymentStatus: true,
            orderStatus: true,
            createdAt: true,
            items: {
              select: {
                id: true,
                itemNameVi: true,
                itemNameEn: true,
                quantity: true,
                lineTotal: true,
                selectedOptions: true,
              },
            },
            shipments: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                carrier: true,
                trackingCode: true,
                status: true,
                shippedAt: true,
                deliveredAt: true,
                note: true,
              },
            },
          },
        },
        loyaltyLogs: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: {
            id: true,
            points: true,
            type: true,
            reason: true,
            orderId: true,
            createdAt: true,
          },
        },
      },
    });

    if (!fullCustomer) {
      return NextResponse.json({
        success: true,
        authenticated: false,
        dbConnected: true,
        data: null,
      });
    }

    return NextResponse.json({
      success: true,
      authenticated: true,
      dbConnected: true,
      data: fullCustomer,
    });
  } catch (error) {
    console.warn('Customer session lookup fallback:', error);
    return NextResponse.json({
      success: true,
      authenticated: false,
      dbConnected: false,
      data: null,
    });
  }
}
