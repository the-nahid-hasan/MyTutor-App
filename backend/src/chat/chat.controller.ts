import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import {
  CurrentUser,
  type SafeUser,
} from '../common/decorators/decorators';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ChatService } from './chat.service';
import { CreateChatDto } from '../posts/dto/post.dto';
import { multerDiskOptions } from '../common/utils/multer.options';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('users/connected/:userId')
  getConnectedUsers(@Param('userId') userId: string) {
    return this.chatService.getConnectedUsers(userId);
  }

  @Post('users/connect/:contactUserId')
  async connectUser(
    @Param('contactUserId') contactUserId: string,
    @CurrentUser() user: SafeUser,
  ) {
    const result = await this.chatService.connectUser(user.id, contactUserId);
    return result.status === 201
      ? { connection: result.connection }
      : { message: result.message, connection: result.connection };
  }

  @Delete('users/connect/:contactUserId')
  disconnectUser(
    @Param('contactUserId') contactUserId: string,
    @CurrentUser() user: SafeUser,
  ) {
    return this.chatService.disconnectUser(user.id, contactUserId);
  }

  @Get('chats/:connectedId')
  getChat(@Param('connectedId') connectedId: string) {
    return this.chatService.getChat(connectedId);
  }

  @Post('chats')
  createChat(@Body() dto: CreateChatDto) {
    return this.chatService.createChat(dto);
  }

  @Delete('chats/:id')
  deleteChat(@Param('id') id: string) {
    return this.chatService.deleteChat(id);
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('upload-image')
  @UseInterceptors(FileInterceptor('image', multerDiskOptions('chat-images')))
  uploadChatImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No image file provided');
    }
    return { url: `/uploads/chat-images/${file.filename}` };
  }
}
