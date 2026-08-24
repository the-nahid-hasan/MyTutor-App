import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import {
  ActiveOnly,
  CurrentUser,
  Roles,
  VerifiedOnly,
  type SafeUser,
} from '../common/decorators/decorators';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ProfileService } from './profile.service';
import {
  ChangeEmailDto,
  ChangePasswordDto,
  UpdateProfileDto,
} from '../auth/dto/auth.dto';
import { multerDiskOptions } from '../common/utils/multer.options';

const userCookieOptions = {
  httpOnly: false,
  maxAge: 24 * 3600 * 1000,
  secure: false,
  sameSite: 'lax' as const,
  path: '/',
};

@Controller('profile')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @ActiveOnly()
  @Get('allTutors')
  getTutors() {
    return this.profileService.getTutors();
  }

  @ActiveOnly()
  @Get(':id')
  getUser(@Param('id') id: string) {
    return this.profileService.getUser(id);
  }

  @ActiveOnly()
  @VerifiedOnly()
  @Post('update-profile')
  updateProfile(
    @Body() dto: UpdateProfileDto,
    @CurrentUser() user: SafeUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.profileService.updateProfile(dto, user.id).then((result) => {
      res.cookie('user', JSON.stringify(result.user), userCookieOptions);
      return result;
    });
  }

  @ActiveOnly()
  @VerifiedOnly()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('update-image')
  @UseInterceptors(FileInterceptor('profilePic', multerDiskOptions()))
  updateProfileImage(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: SafeUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.profileService
      .updateProfileImage(file?.filename, user.id)
      .then((result) => {
        res.cookie('user', JSON.stringify(result.user), userCookieOptions);
        return result;
      });
  }

  @ActiveOnly()
  @VerifiedOnly()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('update-cover')
  @UseInterceptors(FileInterceptor('coverPhoto', multerDiskOptions()))
  updateCoverImage(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: SafeUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.profileService
      .updateCoverImage(file?.filename, user.id)
      .then((result) => {
        res.cookie('user', JSON.stringify(result.user), userCookieOptions);
        return result;
      });
  }

  @ActiveOnly()
  @Post('change-password/:userId')
  changePassword(
    @Param('userId') userId: string,
    @Body() dto: ChangePasswordDto,
    @CurrentUser() user: SafeUser,
  ) {
    if (userId !== user.id) {
      throw new ForbiddenException(
        'You can only change your own password',
      );
    }
    return this.profileService.changePassword(userId, dto);
  }

  @ActiveOnly()
  @Post('change-email/:userId')
  changeEmail(
    @Param('userId') userId: string,
    @Body() dto: ChangeEmailDto,
    @CurrentUser() user: SafeUser,
  ) {
    if (userId !== user.id) {
      throw new ForbiddenException(
        'You can only change your own email',
      );
    }
    return this.profileService.changeEmail(userId, dto);
  }
}
