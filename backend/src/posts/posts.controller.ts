import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Role } from '@prisma/client';
import {
  ActiveOnly,
  CurrentUser,
  Public,
  Roles,
  VerifiedOnly,
  type SafeUser,
} from '../common/decorators/decorators';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { PostsService } from './posts.service';
import { CreatePostDto, CreateTutorRequestDto, UpdatePostDto } from './dto/post.dto';

@Controller('posts')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Public()
  @Get()
  getPosts() {
    return this.postsService.getPosts();
  }

  @Public()
  @Get('request/:postId')
  getTutorRequests(@Param('postId') postId: string) {
    return this.postsService.getTutorRequests(postId);
  }

  @ActiveOnly()
  @VerifiedOnly()
  @Get('my-post/:userId')
  getMyPosts(
    @Param('userId') userId: string,
    @CurrentUser() user: SafeUser,
  ) {
    if (userId !== user.id && user.role !== Role.ADMIN) {
      throw new ForbiddenException('You can only access your own resources');
    }
    return this.postsService.getUserAllPost(userId);
  }

  // Must stay above `@Get(':id')` or the wildcard swallows the literal path.
  @ActiveOnly()
  @VerifiedOnly()
  @Roles(Role.TEACHER)
  @Get('my-requests')
  getMyTutorRequests(@CurrentUser() user: SafeUser) {
    return this.postsService.getMyTutorRequests(user.id);
  }

  @Public()
  @Get(':id')
  getPostById(@Param('id') id: string, @Query('userId') userId?: string) {
    return this.postsService.getPostById(id, userId);
  }

  @ActiveOnly()
  @VerifiedOnly()
  @Roles(Role.STUDENT)
  @Throttle({ default: { limit: 5, ttl: 3_600_000 } })
  @Post()
  createPost(@Body() dto: CreatePostDto, @CurrentUser() user: SafeUser) {
    return this.postsService.createPost(dto, user);
  }

  @ActiveOnly()
  @VerifiedOnly()
  @Roles(Role.TEACHER)
  @Put('booked/:postId')
  bookedPost(@Param('postId') postId: string) {
    return this.postsService.bookedPost(postId);
  }

  @ActiveOnly()
  @VerifiedOnly()
  @Put('updatePost/:id')
  updatePost(
    @Param('id') id: string,
    @Body() dto: UpdatePostDto,
    @CurrentUser() user: SafeUser,
  ) {
    return this.postsService.updatePost(id, dto, user);
  }

  @ActiveOnly()
  @VerifiedOnly()
  @Roles(Role.TEACHER)
  @Throttle({ default: { limit: 10, ttl: 3_600_000 } })
  @Post('request/:postId')
  createTutorRequest(
    @Param('postId') postId: string,
    @Body() dto: CreateTutorRequestDto,
    @CurrentUser() user: SafeUser,
  ) {
    return this.postsService.createTutorRequest(postId, dto.comment ?? '', user);
  }

  @ActiveOnly()
  @VerifiedOnly()
  @Roles(Role.TEACHER)
  @Delete('request/:postId')
  removeTutorRequest(
    @Param('postId') postId: string,
    @CurrentUser() user: SafeUser,
  ) {
    return this.postsService.removeTutorRequest(postId, user);
  }

  @ActiveOnly()
  @VerifiedOnly()
  @Delete(':id')
  deletePost(@Param('id') id: string, @CurrentUser() user: SafeUser) {
    return this.postsService.deletePost(id, user);
  }
}
