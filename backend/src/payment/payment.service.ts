import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from '../posts/dto/post.dto';

const SSLCommerzPayment = require('sslcommerz-lts');

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private baseUrl(): string {
    return this.config.get<string>('app.apiBaseUrl')!;
  }

  async createPayment(dto: CreatePaymentDto) {
    const tranId = randomUUID();
    const base = this.baseUrl();

    const data = {
      total_amount: dto.amount,
      currency: 'BDT',
      tran_id: tranId,
      success_url: `${base}/api/payment/success/${tranId}`,
      fail_url: `${base}/api/payment/fail/${tranId}`,
      cancel_url: `${base}/api/payment/cancel/${tranId}`,
      ipn_url: `${base}/api/payment/ipn`,
      shipping_method: 'Courier',
      product_name: 'Tuition Payment',
      product_category: 'Education',
      product_profile: 'general',
      cus_name: 'Customer Name',
      cus_email: 'customer@example.com',
      cus_add1: 'Dhaka',
      cus_add2: 'Dhaka',
      cus_city: 'Dhaka',
      cus_state: 'Dhaka',
      cus_postcode: '1000',
      cus_country: 'Bangladesh',
      cus_phone: '01711111111',
      cus_fax: '01711111111',
      ship_name: 'Customer Name',
      ship_add1: 'Dhaka',
      ship_add2: 'Dhaka',
      ship_city: 'Dhaka',
      ship_state: 'Dhaka',
      ship_postcode: 1000,
      ship_country: 'Bangladesh',
    };

    await this.prisma.payment.create({
      data: {
        postId: dto.postId,
        amount: dto.amount,
        userId: dto.userId,
        teacherId: dto.teacherId,
        transactionId: tranId,
        status: 'PENDING',
        paymentMethod: 'sslcommerz',
      },
    });

    const sslcz = new SSLCommerzPayment(
      this.config.get<string>('app.storeId'),
      this.config.get<string>('app.storePassword'),
      false,
    );

    const apiResponse = await sslcz.init(data);
    return {
      message: 'Payment initialized successfully',
      GatewayPageURL: apiResponse.GatewayPageURL,
    };
  }

  async successPayment(tranId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { transactionId: tranId },
    });
    if (!payment) {
      return { redirectUrl: this.frontendUrl('/payment-status?state=notfound') };
    }

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'COMPLETED' },
    });
    await this.prisma.post.update({
      where: { id: payment.postId },
      data: { booked: true },
    });

    return {
      redirectUrl: `${this.frontendUrl('/create-meeting')}?status=success&teacherId=${payment.teacherId}&userId=${payment.userId}&postId=${payment.postId}&transactionId=${tranId}`,
    };
  }

  async failPayment(tranId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { transactionId: tranId },
    });
    if (!payment) {
      return { redirectUrl: this.frontendUrl('/payment-status?state=notfound') };
    }
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'FAILED' },
    });
    return {
      redirectUrl: `${this.frontendUrl(`/post/${payment.postId}`)}?status=failed&transactionId=${tranId}`,
    };
  }

  async cancelPayment(tranId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { transactionId: tranId },
    });
    if (!payment) {
      return { redirectUrl: this.frontendUrl('/payment-status?state=notfound') };
    }
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'CANCELLED' },
    });
    return {
      redirectUrl: `${this.frontendUrl(`/post/${payment.postId}`)}?status=cancelled&transactionId=${tranId}`,
    };
  }

  async ipnHandler(body: Record<string, string>) {
    if (body.status === 'VALID') {
      const payment = await this.prisma.payment.findFirst({
        where: { transactionId: body.tran_id },
      });
      if (payment) {
        await this.prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'COMPLETED' },
        });
      }
    }
    return 'IPN received';
  }

  async getPaymentHistory(userId: string, role?: string) {
    const where = role === 'TEACHER' ? { teacherId: userId } : { userId };
    return {
      success: true,
      data: await this.prisma.payment.findMany({
        where,
        include: {
          Post: true,
          User: {
            select: {
              id: true,
              name: true,
              email: true,
              profileImage: true,
            },
          },
          Teacher: {
            select: {
              id: true,
              name: true,
              email: true,
              profileImage: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    };
  }

  private frontendUrl(path: string): string {
    return `${this.config.get<string>('app.frontendUrl')}${path}`;
  }
}
