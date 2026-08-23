import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async getConnectedUsers(userId: string) {
    const connectedUsers = await this.prisma.connectedAccount.findMany({
      where: { OR: [{ userId }, { contactUserId: userId }] },
      include: { ContactUser: true, User: true },
    });
    return { connectedUsers };
  }

  async connectUser(userId: string, contactUserId: string) {
    if (!userId || !contactUserId) {
      throw new BadRequestException('Missing required parameters');
    }
    if (userId === contactUserId) {
      throw new BadRequestException('Cannot connect to yourself');
    }

    const existingConnection = await this.prisma.connectedAccount.findFirst({
      where: {
        OR: [
          { userId, contactUserId },
          { userId: contactUserId, contactUserId: userId },
        ],
      },
    });
    if (existingConnection) {
      return {
        status: 202,
        message: 'Connection already exists',
        connection: existingConnection,
      };
    }

    const connection = await this.prisma.connectedAccount.create({
      data: { userId, contactUserId },
    });
    return { status: 201, connection };
  }

  async disconnectUser(userId: string, contactUserId: string) {
    const connection = await this.prisma.connectedAccount.findFirst({
      where: {
        OR: [
          { userId, contactUserId },
          { userId: contactUserId, contactUserId: userId },
        ],
      },
    });
    if (!connection) {
      throw new NotFoundException('Connection not found');
    }
    await this.prisma.connectedAccount.delete({ where: { id: connection.id } });
    return { message: 'Disconnected' };
  }

  async getChat(connectedId: string) {
    const chat = await this.prisma.chat.findMany({
      where: { connectedId },
      orderBy: { createdAt: 'asc' },
    });
    return { chat };
  }

  async createChat(data: {
    connectedId: string;
    senderId: string;
    receiverId: string;
    message?: string;
  }) {
    const chat = await this.prisma.chat.create({ data });
    return { chat };
  }

  async deleteChat(id: string) {
    await this.prisma.chat.delete({ where: { id } });
    return { message: 'Chat deleted' };
  }
}
