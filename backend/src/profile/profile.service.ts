import { Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { unlinkSync } from 'fs';
import { PrismaService } from '../prisma/prisma.service';
import {
  BadRequestError,
  NotFoundError,
} from '../common/exceptions/base.exception';
import { ErrorCode } from '../common/exceptions/error-codes.enum';
import {
  ChangeEmailDto,
  ChangePasswordDto,
  UpdateProfileDto,
} from '../auth/dto/auth.dto';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async updateProfile(dto: UpdateProfileDto, userId: string) {
    const updateData: Record<string, unknown> = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.bio !== undefined) updateData.bio = dto.bio;
    if (dto.email !== undefined) updateData.email = dto.email;
    if (dto.location !== undefined) updateData.location = dto.location;
    if (dto.phone !== undefined) updateData.phone = dto.phone;
    if (dto.education && dto.education.length > 0) {
      updateData.education = dto.education
        .filter((element) => element.trim() !== '')
        .join('#');
    }
    if (dto.skills && dto.skills.length > 0) {
      updateData.skills = dto.skills
        .filter((element) => element.trim() !== '')
        .join('#');
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    const userResponse = {
      ...user,
      education: user.education ? user.education.split('#') : [],
      skills: user.skills ? user.skills.split('#') : [],
    };

    return {
      message: 'Update Successful!',
      user: userResponse,
      updatedFields: Object.keys(updateData),
    };
  }

  async updateProfileImage(filename: string | undefined, userId: string) {
    const userBefore = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { profileImage: filename },
    });
    if (userBefore?.profileImage) {
      try {
        unlinkSync(`uploads/${userBefore.profileImage}`);
      } catch {
        // old file may already be gone
      }
    }
    return { message: 'Update Successful!', user };
  }

  async updateCoverImage(filename: string | undefined, userId: string) {
    const userBefore = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { coverImage: filename },
    });
    if (userBefore?.coverImage) {
      try {
        unlinkSync(`uploads/${userBefore.coverImage}`);
      } catch {
        // old file may already be gone
      }
    }
    return { message: 'Update Successful!', user };
  }

  async getUser(id: string) {
    const user = await this.prisma.user.findFirst({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return {
      user: {
        ...user,
        education: user.education?.split('#') || [],
        skills: user.skills?.split('#') || [],
      },
    };
  }

  async getTutors() {
    const users = await this.prisma.user.findMany({
      where: { role: 'TEACHER' },
      select: {
        id: true,
        name: true,
        skills: true,
        profileImage: true,
        role: true,
        RatingTo: { select: { rating: true } },
      },
    });

    const tutors = users.map((user) => {
      const totalRatings = user.RatingTo.length;
      const averageRating =
        totalRatings > 0
          ? user.RatingTo.reduce((acc, curr) => acc + curr.rating, 0) /
            totalRatings
          : 0;
      const { RatingTo, ...userWithoutRating } = user;
      return { ...userWithoutRating, totalRatings, averageRating };
    });

    return { tutors };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError('User not found!', ErrorCode.USER_NOT_FOUND);
    }
    if (!bcrypt.compareSync(dto.currentPassword, user.password)) {
      throw new BadRequestError(
        'Incorrect password',
        ErrorCode.INCORRECT_PASSWORD,
      );
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: bcrypt.hashSync(dto.newPassword, 12) },
    });
    return { message: 'Password updated successfully' };
  }

  async changeEmail(userId: string, dto: ChangeEmailDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError('User not found!', ErrorCode.USER_NOT_FOUND);
    }
    if (!bcrypt.compareSync(dto.password, user.password)) {
      throw new BadRequestError(
        'Incorrect password',
        ErrorCode.INCORRECT_PASSWORD,
      );
    }
    const existingUser = await this.prisma.user.findFirst({
      where: { email: dto.email },
    });
    if (existingUser) {
      throw new BadRequestError(
        'Email already in use',
        ErrorCode.EMAIL_ALREADY_IN_USE,
      );
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { email: dto.email },
    });
    return { message: 'Email updated successfully!' };
  }
}
