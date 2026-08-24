import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../common/exceptions/base.exception';
import { ErrorCode } from '../common/exceptions/error-codes.enum';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  // ---- admin auth --------------------------------------------------------
  async adminLogin(email: string, password: string) {
    const admin = await this.prisma.user.findFirst({
      where: { email, role: 'ADMIN' },
    });
    if (!admin) {
      throw new UnauthorizedError('Invalid credentials');
    }
    if (!admin.verified) {
      throw new UnauthorizedError(
        'Admin account not verified',
        ErrorCode.USER_NOT_VERIFIED,
      );
    }
    if (admin.status !== 'active') {
      throw new ForbiddenError('Admin account is not active');
    }
    const { compareSync } = require('bcrypt');
    if (!compareSync(password, admin.password)) {
      throw new UnauthorizedError('Invalid credentials');
    }
    const { password: _pw, ...adminData } = admin;
    return adminData;
  }

  async createAdminUser(name: string, email: string, password: string) {
    const existingAdmin = await this.prisma.user.findFirst({
      where: { email },
    });
    if (existingAdmin) {
      throw new BadRequestError(
        'Admin already exists',
        ErrorCode.USER_ALREADY_EXISTS,
      );
    }
    const adminCount = await this.prisma.user.count({
      where: { role: 'ADMIN' },
    });
    if (adminCount > 0) {
      throw new ForbiddenError('Admin creation not allowed');
    }
    const { hashSync } = require('bcrypt');
    const admin = await this.prisma.user.create({
      data: {
        name,
        email,
        password: hashSync(password, 12),
        role: 'ADMIN',
        verified: true,
        status: 'active',
      },
    });
    const { password: _pw, ...adminData } = admin;
    return adminData;
  }

  // ---- dashboard data ------------------------------------------------------
  async getDashboardData() {
    const [users, posts, ratings, meetings, payments, chats] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.post.count(),
        this.prisma.rating.count(),
        this.prisma.meeting.count(),
        this.prisma.payment.count(),
        this.prisma.chat.count(),
      ]);
    return { users, posts, ratings, meetings, payments, chats };
  }

  async getPublicStatistics() {
    const [qualifiedTutors, happyStudents, totalPayments, completedPayments] =
      await Promise.all([
        this.prisma.user.count({ where: { role: 'TEACHER', status: 'active' } }),
        this.prisma.user.count({ where: { role: 'STUDENT', status: 'active' } }),
        this.prisma.payment.count(),
        this.prisma.payment.count({ where: { status: 'COMPLETED' } }),
      ]);
    const successRate =
      totalPayments > 0
        ? Math.round((completedPayments / totalPayments) * 100)
        : 98;
    return {
      success: true,
      data: {
        qualifiedTutors,
        happyStudents,
        successRate: Math.min(successRate, 100),
      },
    };
  }

  async getDashboardAnalytics() {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [usersByMonth, postsByMonth, meetingsByMonth, paymentsByMonth] =
      await Promise.all([
        this.prisma.user.groupBy({
          by: ['createdAt'],
          _count: { id: true },
        }),
        this.prisma.post.groupBy({
          by: ['createdAt'],
          _count: { id: true },
        }),
        this.prisma.meeting.groupBy({
          by: ['start'],
          _count: { id: true },
        }),
        this.prisma.payment.groupBy({
          by: ['createdAt'],
          _count: { id: true },
        }),
      ]);

    const monthly = Array.from({ length: 6 }, (_, i) => {
      const month = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      return {
        month: month.toLocaleString('default', { month: 'short' }),
        users: 0,
        posts: 0,
        meetings: 0,
        payments: 0,
      };
    });

    const bucket = (
      rows: { _count: { id: number } }[],
      dateField: Date,
      key: 'users' | 'posts' | 'meetings' | 'payments',
    ) => {
      const d = new Date(dateField);
      if (d < sixMonthsAgo) return;
      const idx =
        (d.getFullYear() - sixMonthsAgo.getFullYear()) * 12 +
        (d.getMonth() - sixMonthsAgo.getMonth());
      if (idx >= 0 && idx < 6) monthly[idx][key] += rows[0]._count.id;
    };

    usersByMonth.forEach((r: any) => bucket([r], r.createdAt, 'users'));
    postsByMonth.forEach((r: any) => bucket([r], r.createdAt, 'posts'));
    meetingsByMonth.forEach((r: any) => bucket([r], r.start, 'meetings'));
    paymentsByMonth.forEach((r: any) => bucket([r], r.createdAt, 'payments'));

    const [
      totalUsers,
      activeUsers,
      blockedUsers,
      totalTeachers,
      totalStudents,
      totalPosts,
      bookedPosts,
      totalMeetings,
      totalPayments,
      completedPayments,
      pendingVerifications,
      totalRevenue,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: 'active' } }),
      this.prisma.user.count({ where: { status: 'blocked' } }),
      this.prisma.user.count({ where: { role: 'TEACHER' } }),
      this.prisma.user.count({ where: { role: 'STUDENT' } }),
      this.prisma.post.count(),
      this.prisma.post.count({ where: { booked: true } }),
      this.prisma.meeting.count(),
      this.prisma.payment.count(),
      this.prisma.payment.count({ where: { status: 'COMPLETED' } }),
      this.prisma.emailVerification.count(),
      this.prisma.payment.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amount: true },
      }),
    ]);

    return {
      overview: {
        totalUsers,
        activeUsers,
        blockedUsers,
        totalTeachers,
        totalStudents,
        totalPosts,
        bookedPosts,
        totalMeetings,
        totalPayments,
        completedPayments,
        pendingVerifications,
        totalRevenue: totalRevenue._sum.amount || 0,
      },
      monthly,
    };
  }

  // ---- users ---------------------------------------------------------------
  async getUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async getUserById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        verified: true,
        createdAt: true,
        profileImage: true,
      },
    });
    if (!user) {
      throw new NotFoundError('User not found', ErrorCode.USER_NOT_FOUND);
    }
    return user;
  }

  async updateUserStatus(id: string, status: string) {
    return this.prisma.user.update({ where: { id }, data: { status } });
  }

  async deleteUser(id: string) {
    await this.prisma.user.delete({ where: { id } });
    return { message: 'User deleted successfully' };
  }

  // ---- posts ----------------------------------------------------------------
  async getPosts() {
    return this.prisma.post.findMany({
      include: {
        User: { select: { id: true, name: true, email: true } },
        TutorRequest: {
          include: { User: { select: { id: true, name: true, email: true } } },
        },
        Rating: {
          include: {
            ratingByUser: { select: { id: true, name: true, email: true } },
          },
        },
        Meeting: true,
        Payment: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deletePost(id: string) {
    await this.prisma.post.delete({ where: { id } });
    return { message: 'Post deleted successfully' };
  }

  async updatePostStatus(id: string, booked: boolean) {
    return this.prisma.post.update({ where: { id }, data: { booked } });
  }

  // ---- payments ---------------------------------------------------------------
  async getPayments() {
    return this.prisma.payment.findMany({
      include: {
        User: { select: { id: true, name: true, email: true } },
        Teacher: { select: { id: true, name: true, email: true } },
        Post: {
          select: {
            id: true,
            subject: true,
            Class: true,
            medium: true,
            description: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deletePayment(id: string) {
    await this.prisma.payment.delete({ where: { id } });
    return { message: 'Payment deleted successfully' };
  }

  async updatePaymentStatus(id: string, status: string) {
    return this.prisma.payment.update({ where: { id }, data: { status } });
  }

  // ---- meetings -----------------------------------------------------------------
  async getMeetings() {
    return this.prisma.meeting.findMany({
      include: {
        User: { select: { id: true, name: true, email: true } },
        Teacher: { select: { id: true, name: true, email: true } },
        Post: {
          select: {
            id: true,
            subject: true,
            Class: true,
            medium: true,
            description: true,
            fees: true,
          },
        },
        Rating: {
          select: { id: true, rating: true, review: true, ratingBy: true, ratingTo: true },
        },
      },
      orderBy: { start: 'desc' },
    });
  }

  async deleteMeeting(id: string) {
    await this.prisma.meeting.delete({ where: { id } });
    return { message: 'Meeting deleted successfully' };
  }

  async updateMeeting(
    id: string,
    data: { title?: string; start?: string; end?: string; link?: string; date?: string },
  ) {
    return this.prisma.meeting.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.start !== undefined ? { start: new Date(data.start) } : {}),
        ...(data.end !== undefined ? { end: new Date(data.end) } : {}),
        ...(data.link !== undefined ? { link: data.link } : {}),
        ...(data.date !== undefined ? { date: new Date(data.date) } : {}),
      },
    });
  }

  // ---- email verifications ---------------------------------------------------------
  async getEmailVerifications() {
    return this.prisma.emailVerification.findMany({
      include: {
        User: {
          select: {
            id: true,
            name: true,
            email: true,
            verified: true,
            role: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteEmailVerification(id: string) {
    await this.prisma.emailVerification.delete({ where: { id } });
    return { message: 'Email verification deleted successfully' };
  }

  async resendEmailVerification(id: string) {
    const verification = await this.prisma.emailVerification.findUnique({
      where: { id },
      include: { User: true },
    });
    if (!verification) {
      throw new NotFoundError('Verification not found');
    }
    if (verification.User) {
      await this.mail.sendEmail(
        verification.User.email,
        'MyTutor - Verify your email address',
        `Your verification code is: ${verification.token}`,
        this.mail.verificationEmailHtml(verification.token),
      );
    }
    await this.prisma.emailVerification.update({
      where: { id },
      data: { updatedAt: new Date() },
    });
    return { message: 'Email verification resent successfully' };
  }

  // ---- reports (admin legacy endpoint) --------------------------------------------
  async getReports() {
    const [userCount, postCount, paymentCount, completedPayments, revenue] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.post.count(),
        this.prisma.payment.count(),
        this.prisma.payment.count({ where: { status: 'COMPLETED' } }),
        this.prisma.payment.aggregate({
          where: { status: 'COMPLETED' },
          _sum: { amount: true },
        }),
      ]);
    return {
      users: userCount,
      posts: postCount,
      payments: paymentCount,
      completedPayments,
      revenue: revenue._sum.amount || 0,
    };
  }
}
