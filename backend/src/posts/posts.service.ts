import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ForbiddenError, NotFoundError } from '../common/exceptions/base.exception';
import { ErrorCode } from '../common/exceptions/error-codes.enum';
import type { SafeUser } from '../common/decorators/decorators';
import { CreatePostDto, UpdatePostDto } from './dto/post.dto';

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  async getPosts() {
    const posts = await this.prisma.post.findMany({
      where: { booked: false },
      include: { User: true, TutorRequest: true },
      orderBy: { createdAt: 'desc' },
    });
    return { posts };
  }

  async getPostById(id: string, userId?: string) {
    const interested = await this.prisma.tutorRequest.findFirst({
      where: { postId: id, ...(userId ? { userId } : {}) },
    });
    const post = await this.prisma.post.findFirst({
      where: { id },
      include: { User: true, TutorRequest: true },
    });
    return { post, interested: interested ? true : false };
  }

  async getUserAllPost(userId: string) {
    const posts = await this.prisma.post.findMany({
      where: { userId },
      include: { TutorRequest: true },
      orderBy: { createdAt: 'desc' },
    });
    return { posts, message: 'Get user post success!' };
  }

  /**
   * Every tuition a tutor has applied to, including ones already booked —
   * `getPosts` only returns open posts, so applications cannot be derived
   * from the feed alone.
   */
  async getMyTutorRequests(userId: string) {
    const requests = await this.prisma.tutorRequest.findMany({
      where: { userId },
      include: { Post: { include: { User: true, TutorRequest: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return { requests };
  }

  async createPost(dto: CreatePostDto, user: SafeUser) {
    if (user.role === 'TEACHER') {
      throw new ForbiddenError('Only student can create post!', ErrorCode.FORBIDDEN);
    }
    await this.prisma.post.create({
      data: {
        medium: dto.medium,
        Class: dto.selectedClass,
        subject: dto.subject,
        fees: dto.fees,
        description: dto.description,
        preferableTime: dto.preferableTime,
        preferableDate: dto.preferableDate,
        userId: user.id,
      },
    });
    return { message: 'Create post successful!' };
  }

  async updatePost(id: string, dto: UpdatePostDto, user: SafeUser) {
    await this.ensureOwnerOrAdmin(id, user, 'You can only update your own posts');
    await this.prisma.post.update({
      where: { id },
      data: {
        medium: dto.medium,
        Class: dto.selectedClass,
        subject: dto.subject,
        fees: dto.fees,
        description: dto.description,
        preferableTime: dto.preferableTime,
        preferableDate: dto.preferableDate,
      },
    });
    return { message: 'Update post success!' };
  }

  async deletePost(id: string, user: SafeUser) {
    await this.ensureOwnerOrAdmin(id, user, 'You can only delete your own posts');
    await this.prisma.post.delete({ where: { id } });
    return { message: 'Delete post success!' };
  }

  async bookedPost(postId: string) {
    await this.prisma.post.update({
      where: { id: postId },
      data: { booked: true },
    });
    return { message: 'Post booked success!' };
  }

  async getTutorRequests(postId: string) {
    const allRequest = await this.prisma.tutorRequest.findMany({
      where: { postId },
      include: { User: true },
    });
    return { allRequest };
  }

  async createTutorRequest(postId: string, comment: string, user: SafeUser) {
    if (user.role !== 'TEACHER') {
      throw new ForbiddenError('Only teacher can request tutor!', ErrorCode.FORBIDDEN);
    }
    await this.prisma.tutorRequest.create({
      data: { postId, userId: user.id, comment },
    });
    return { message: 'Request tutor success!' };
  }

  async removeTutorRequest(postId: string, user: SafeUser) {
    if (user.role !== 'TEACHER') {
      throw new ForbiddenError('Only Author can delete!', ErrorCode.FORBIDDEN);
    }
    const data = await this.prisma.tutorRequest.findFirst({
      where: { postId, userId: user.id },
    });
    if (!data) {
      throw new NotFoundError('Request not found!', ErrorCode.NOT_FOUND);
    }
    await this.prisma.tutorRequest.delete({ where: { id: data.id } });
    return { message: 'Remove successful!' };
  }

  private async ensureOwnerOrAdmin(postId: string, user: SafeUser, message: string) {
    if (user.role === 'ADMIN') return;
    const post = await this.prisma.post.findFirst({
      where: { id: postId },
      select: { userId: true },
    });
    if (!post) {
      throw new NotFoundError('Post not found!', ErrorCode.NOT_FOUND);
    }
    if (post.userId !== user.id) {
      throw new ForbiddenError(message, ErrorCode.FORBIDDEN);
    }
  }
}
