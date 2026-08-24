import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRatingDto } from '../posts/dto/post.dto';

@Controller('rating')
export class RatingController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('review')
  async createRating(@Body() dto: CreateRatingDto) {
    await this.prisma.rating.create({
      data: {
        rating: dto.rating,
        review: dto.review,
        postId: dto.postId,
        ratingBy: dto.ratingBy,
        ratingTo: dto.ratingTo,
        meetingId: dto.meetingId,
      },
    });
    return { message: 'Rating created successfully' };
  }

  @Get('allRatingByUser/:userId')
  async allRatingByUser(@Param('userId') userId: string) {
    const ratings = await this.prisma.rating.findMany({
      where: { ratingTo: userId },
      include: { ratingByUser: true },
      orderBy: { ratedAt: 'desc' },
    });
    return { ratings };
  }

  @Get(':id')
  async getRatingById(@Param('id') id: string) {
    return this.prisma.rating.findUnique({ where: { id } });
  }
}
