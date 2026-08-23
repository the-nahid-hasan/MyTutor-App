import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from '../posts/dto/post.dto';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('create')
  createPayment(@Body() dto: CreatePaymentDto) {
    return this.paymentService.createPayment(dto);
  }

  // SSLCommerz posts the user's browser back to these URLs; we then redirect
  @Post('success/:tranId')
  @HttpCode(302)
  async successPayment(
    @Param('tranId') tranId: string,
    @Res() res: Response,
  ) {
    const { redirectUrl } = await this.paymentService.successPayment(tranId);
    return res.redirect(302, redirectUrl);
  }

  @Post('fail/:tranId')
  @HttpCode(302)
  async failPayment(@Param('tranId') tranId: string, @Res() res: Response) {
    const { redirectUrl } = await this.paymentService.failPayment(tranId);
    return res.redirect(302, redirectUrl);
  }

  @Post('cancel/:tranId')
  @HttpCode(302)
  async cancelPayment(@Param('tranId') tranId: string, @Res() res: Response) {
    const { redirectUrl } = await this.paymentService.cancelPayment(tranId);
    return res.redirect(302, redirectUrl);
  }

  @Post('ipn')
  @HttpCode(200)
  ipnHandler(@Body() body: Record<string, string>) {
    return this.paymentService.ipnHandler(body);
  }

  @UseGuards(JwtAuthGuard)
  @Get('history/:userId')
  getPaymentHistory(
    @Param('userId') userId: string,
    @Query('role') role?: string,
  ) {
    return this.paymentService.getPaymentHistory(userId, role);
  }
}
