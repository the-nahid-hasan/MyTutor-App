import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';

interface SendMessagePayload {
  senderId: string;
  receiverId: string;
  message: string;
  connectedId: string;
}

@WebSocketGateway({
  namespace: '/',
  cors: { origin: true, credentials: true },
  transports: ['websocket', 'polling'],
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);
  private readonly onlineUsers = new Map<string, string>();

  constructor(private readonly prisma: PrismaService) {}

  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId as string;
    if (userId) {
      this.onlineUsers.set(userId, client.id);
      this.server.emit('onlineUsers', Array.from(this.onlineUsers.keys()));
      this.logger.log(`User connected: ${userId} (${client.id})`);
    }
  }

  handleDisconnect(client: Socket) {
    for (const [userId, socketId] of this.onlineUsers.entries()) {
      if (socketId === client.id) {
        this.onlineUsers.delete(userId);
        this.server.emit('onlineUsers', Array.from(this.onlineUsers.keys()));
        this.logger.log(`User disconnected: ${userId}`);
        break;
      }
    }
  }

  @SubscribeMessage('joinConversation')
  handleJoin(@ConnectedSocket() client: Socket, @MessageBody() connectedId: string) {
    client.join(connectedId);
  }

  @SubscribeMessage('leaveConversation')
  handleLeave(@ConnectedSocket() client: Socket, @MessageBody() connectedId: string) {
    client.leave(connectedId);
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: SendMessagePayload,
  ) {
    try {
      const newMessage = await this.prisma.chat.create({
        data: {
          senderId: payload.senderId,
          receiverId: payload.receiverId,
          message: payload.message,
          connectedId: payload.connectedId,
        },
      });

      this.server.to(payload.connectedId).emit('newMessage', newMessage);

      const receiverSocketId = this.onlineUsers.get(payload.receiverId);
      if (receiverSocketId) {
        this.server.to(receiverSocketId).emit('messageStatus', {
          messageId: newMessage.id,
          status: 'delivered',
        });
      }

      return { success: true, message: newMessage };
    } catch (error) {
      this.logger.error(`Error saving message: ${String(error)}`);
      client.emit('messageError', { error: 'Failed to send message' });
      return { success: false, error: 'Failed to send message' };
    }
  }

  @SubscribeMessage('deleteMessage')
  async handleDeleteMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { messageId: string; connectedId: string },
  ) {
    try {
      await this.prisma.chat.delete({ where: { id: payload.messageId } });
      this.server.to(payload.connectedId).emit('messageDeleted', payload.messageId);
    } catch (error) {
      this.logger.error(`Error deleting message: ${String(error)}`);
      client.emit('messageError', { error: 'Failed to delete message' });
    }
  }

  @SubscribeMessage('markAsRead')
  async handleMarkAsRead(
    @MessageBody() payload: { messageIds: string[]; connectedId: string },
  ) {
    try {
      for (const messageId of payload.messageIds) {
        const message = await this.prisma.chat.findUnique({
          where: { id: messageId },
        });
        if (message) {
          const senderSocketId = this.onlineUsers.get(message.senderId);
          if (senderSocketId) {
            this.server.to(senderSocketId).emit('messageStatus', {
              messageId,
              status: 'read',
            });
          }
        }
      }
    } catch (error) {
      this.logger.error(`Error marking messages as read: ${String(error)}`);
    }
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { connectedId: string; isTyping: boolean },
  ) {
    const userId = client.handshake.query.userId as string;
    client
      .to(payload.connectedId)
      .emit('userTyping', { connectedId: userId, isTyping: payload.isTyping });
  }
}
