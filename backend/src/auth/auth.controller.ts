import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import {
  CurrentUser,
  Public,
  type SafeUser,
} from '../common/decorators/decorators';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  EmailVerificationDto,
  ForgotPasswordDto,
  GoogleAuthDto,
  LoginDto,
  ResetPasswordDto,
  SignupDto,
} from './dto/auth.dto';
import { multerDiskOptions } from '../common/utils/multer.options';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { user, token } = await this.authService.login(dto);
    const cookieOptions = this.authService.cookieOptions();
    res.cookie('token', token, cookieOptions);
    res.cookie('user', JSON.stringify(user), cookieOptions);
    return { success: true, message: 'Login successful!', user };
  }

  @Public()
  @Post('signup')
  @UseInterceptors(FileInterceptor('profileImage', multerDiskOptions()))
  @HttpCode(201)
  async signup(
    @Body() dto: SignupDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.authService.signup(dto, file?.filename);
  }

  @Public()
  @Post('google')
  @HttpCode(200)
  async googleAuth(
    @Body() dto: GoogleAuthDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, token } = await this.authService.googleAuth(dto);
    const cookieOptions = this.authService.cookieOptions();
    res.cookie('token', token, cookieOptions);
    res.cookie('user', JSON.stringify(user), cookieOptions);
    return { success: true, message: 'Google authentication successful!', user };
  }

  @Public()
  @Put('verify')
  async verifyEmail(
    @Body() dto: EmailVerificationDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, token } = await this.authService.verifyEmail(dto);
    const cookieOptions = this.authService.cookieOptions();
    res.cookie('token', token, cookieOptions);
    res.cookie('user', JSON.stringify(user), cookieOptions);
    return {
      success: true,
      message: 'Email verified successfully! You are now logged in.',
    };
  }

  @Public()
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password/:ResetToken/:userId')
  async resetPassword(
    @Param('ResetToken') resetToken: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: ResetPasswordDto,
  ) {
    return this.authService.resetPassword(resetToken, userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('logout')
  async logout(@Res({ passthrough: true }) res: Response) {
    const options = { httpOnly: false, secure: false, sameSite: 'lax' as const, path: '/' };
    res.clearCookie('token', options);
    res.clearCookie('user', options);
    return { success: true, message: 'Logout successful!' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: SafeUser) {
    return { user };
  }
}
