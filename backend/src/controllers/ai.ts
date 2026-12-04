import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { prisma } from '../index'
import { EMAIL, GEMINI_MODEL } from '../secrets'
import { createLogger } from '../services/logger'
import emailService from '../services/email'
import {
  chatbotReply,
  generatePostDescription,
  generateProposalComment,
  isAIConfigured,
  recommendTutors,
  suggestChatReply,
  summarizeChat,
  TutorCandidate
} from '../services/ai'

const logger = createLogger('ai-controller')

const chatbotSchema = z.object({
  message: z.string().max(4000).optional().default(''),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000)
      })
    )
    .max(20)
    .optional(),
  imageBase64: z.string().max(8_000_000).optional(),
  imageMimeType: z
    .enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
    .optional()
}).refine((data) => data.message.trim().length > 0 || Boolean(data.imageBase64), {
  message: 'Either a message or an image is required'
})

const notifyAdminSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().optional().or(z.literal('')),
  subject: z.string().min(2).max(200),
  message: z.string().min(5).max(3000)
})

const recommendTutorsSchema = z.object({
  postId: z.string().uuid().optional(),
  subject: z.string().max(120).optional(),
  classLevel: z.string().max(120).optional(),
  medium: z.string().max(120).optional(),
  fees: z.string().max(60).optional(),
  description: z.string().max(1000).optional(),
  query: z.string().max(500).optional(),
  limit: z.number().int().min(1).max(12).optional()
})

const postDescriptionSchema = z.object({
  medium: z.string().max(100).optional(),
  classLevel: z.string().max(100).optional(),
  subject: z.string().max(120).optional(),
  fees: z.string().max(60).optional(),
  preferableTime: z.string().max(100).optional(),
  duration: z.string().max(40).optional(),
  notes: z.string().max(400).optional()
})

const proposalSchema = z.object({
  postId: z.string().uuid()
})

const chatAssistSchema = z.object({
  connectedId: z.string().uuid()
})

export const getAIStatus = async (_req: Request, res: Response) => {
  res.json({
    configured: isAIConfigured(),
    model: GEMINI_MODEL
  })
}

export const postChatbot = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const parsed = chatbotSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid chatbot request'
      })
    }

    const { message, history, imageBase64, imageMimeType } = parsed.data
    const cleanBase64 = imageBase64
      ? imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '')
      : undefined

    const userContext = req.user
      ? {
          id: req.user.id,
          name: req.user.name,
          role: req.user.role,
          grade: req.user.grade
        }
      : null

    const result = await chatbotReply({
      message: message.trim() || 'Please analyze and solve the problem in this image.',
      history,
      imageBase64: cleanBase64,
      imageMimeType: cleanBase64 ? imageMimeType || 'image/jpeg' : undefined,
      userContext
    })

    res.json(result)
  } catch (error) {
    logger.error('Chatbot controller error', { error })
    next(error)
  }
}

export const notifyAdminFromChatbot = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const parsed = notifyAdminSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid notification payload'
      })
    }

    const senderName = req.user?.name || parsed.data.name || 'Guest User'
    const senderEmail = req.user?.email || parsed.data.email || 'Not provided'
    const senderRole = req.user?.role || 'VISITOR'
    const { subject, message } = parsed.data

    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', status: 'active' },
      select: { id: true, email: true, name: true }
    })

    const formattedMessage = `[AI Chatbot Support] ${subject} — From: ${senderName} (${senderRole}, ${senderEmail}): ${message}`

    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((admin) => ({
          userId: admin.id,
          type: 'AI_CHATBOT_SUPPORT',
          message: formattedMessage.slice(0, 1000),
          link: '/dashboard'
        }))
      })
    }

    // Attempt email notification asynchronously so SMTP latency never blocks chatbot response
    if (EMAIL) {
      const recipients = Array.from(
        new Set([
          ...admins.map((a) => a.email).filter(Boolean),
          EMAIL
        ])
      ).join(',')

      emailService
        .sendEmail(
          recipients,
          `[MyTutor AI Support] ${subject}`,
          `New inquiry submitted via MyTutor AI Chatbot:\n\nFrom: ${senderName} (${senderRole})\nEmail: ${senderEmail}\nSubject: ${subject}\n\nMessage:\n${message}`,
          `<h3>New Inquiry via MyTutor AI Chatbot</h3>
           <p><strong>From:</strong> ${senderName} (${senderRole})</p>
           <p><strong>Email:</strong> ${senderEmail}</p>
           <p><strong>Subject:</strong> ${subject}</p>
           <p><strong>Message:</strong><br/>${message.replace(/\n/g, '<br/>')}</p>`
        )
        .catch((emailErr) => {
          logger.warn('Failed to send admin notification email', { emailErr })
        })
    }

    logger.info('Admin notified from AI chatbot', {
      senderName,
      senderRole,
      adminCount: admins.length
    })

    res.status(201).json({
      success: true,
      notifiedAdmins: admins.length,
      message: 'Your message has been delivered to the platform Admin.'
    })
  } catch (error) {
    logger.error('Notify admin error', { error })
    next(error)
  }
}

export const getAdminNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30
    })
    res.json({ notifications })
  } catch (error) {
    next(error)
  }
}

export const markNotificationRead = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params
    await prisma.notification.updateMany({
      where: { id, userId: req.user.id },
      data: { isRead: true }
    })
    res.json({ success: true })
  } catch (error) {
    next(error)
  }
}

export const recommendTutorsHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const parsed = recommendTutorsSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid recommendation request'
      })
    }

    const { postId, limit = 5, ...rest } = parsed.data
    let criteria = { ...rest }

    if (postId) {
      const post = await prisma.post.findUnique({
        where: { id: postId }
      })
      if (!post) {
        return res.status(404).json({ message: 'Post not found' })
      }
      criteria = {
        subject: post.subject,
        classLevel: post.Class,
        medium: post.medium,
        fees: post.fees,
        description: post.description,
        query: rest.query
      }
    }

    const teachers = await prisma.user.findMany({
      where: {
        role: 'TEACHER',
        status: 'active'
      },
      select: {
        id: true,
        name: true,
        skills: true,
        education: true,
        bio: true,
        location: true,
        profileImage: true,
        RatingTo: {
          select: { rating: true }
        }
      }
    })

    const candidates: TutorCandidate[] = teachers.map((t) => {
      const totalRatings = t.RatingTo.length
      const averageRating =
        totalRatings > 0
          ? t.RatingTo.reduce((sum, r) => sum + r.rating, 0) / totalRatings
          : 0
      return {
        id: t.id,
        name: t.name,
        skills: t.skills,
        education: t.education,
        bio: t.bio,
        location: t.location,
        profileImage: t.profileImage,
        averageRating,
        totalRatings
      }
    })

    const { recommendations, mode } = await recommendTutors(criteria, candidates, limit)
    const candidateMap = new Map(candidates.map((c) => [c.id, c]))

    const hydrated = recommendations
      .map((rec) => {
        const tutor = candidateMap.get(rec.tutorId)
        if (!tutor) return null
        return {
          ...tutor,
          matchScore: rec.score,
          matchReason: rec.reason
        }
      })
      .filter(Boolean)

    res.json({
      recommendations: hydrated,
      mode
    })
  } catch (error) {
    logger.error('Recommend tutors error', { error })
    next(error)
  }
}

export const generatePostDescriptionHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const parsed = postDescriptionSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid post description input'
      })
    }

    const result = await generatePostDescription(parsed.data)
    res.json(result)
  } catch (error) {
    logger.error('Generate post description error', { error })
    next(error)
  }
}

export const generateProposalHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const parsed = proposalSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ message: 'Valid postId is required' })
    }

    const post = await prisma.post.findUnique({
      where: { id: parsed.data.postId }
    })
    if (!post) {
      return res.status(404).json({ message: 'Post not found' })
    }

    const tutor = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { name: true, skills: true, education: true, bio: true }
    })

    const result = await generateProposalComment({
      post: {
        subject: post.subject,
        classLevel: post.Class,
        medium: post.medium,
        fees: post.fees,
        description: post.description,
        preferableTime: post.preferableTime || undefined
      },
      tutor: {
        name: tutor?.name || req.user.name,
        skills: tutor?.skills,
        education: tutor?.education,
        bio: tutor?.bio
      }
    })

    res.json(result)
  } catch (error) {
    logger.error('Generate proposal error', { error })
    next(error)
  }
}

async function loadAuthorizedChat(connectedId: string, currentUserId: string) {
  const connection = await prisma.connectedAccount.findUnique({
    where: { id: connectedId },
    include: {
      User: { select: { id: true, name: true, role: true } },
      ContactUser: { select: { id: true, name: true, role: true } }
    }
  })

  if (!connection) {
    return { errorStatus: 404, errorMessage: 'Conversation not found' }
  }

  if (connection.userId !== currentUserId && connection.contactUserId !== currentUserId) {
    return { errorStatus: 403, errorMessage: 'Access denied to this conversation' }
  }

  const messages = await prisma.chat.findMany({
    where: { connectedId },
    orderBy: { createdAt: 'asc' },
    take: 40
  })

  const isInitiator = connection.userId === currentUserId
  const currentUser = isInitiator ? connection.User : connection.ContactUser
  const otherUser = isInitiator ? connection.ContactUser : connection.User

  const formattedMessages = messages.map((m) => ({
    senderId: m.senderId,
    senderName: m.senderId === currentUser.id ? currentUser.name : otherUser.name,
    message: m.message || '',
    type: m.type,
    createdAt: m.createdAt
  }))

  return {
    currentUser,
    otherUser,
    formattedMessages
  }
}

export const chatSummaryHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const parsed = chatAssistSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ message: 'Valid connectedId is required' })
    }

    const loaded = await loadAuthorizedChat(parsed.data.connectedId, req.user.id)
    if ('errorStatus' in loaded) {
      return res.status(loaded.errorStatus!).json({ message: loaded.errorMessage })
    }

    const result = await summarizeChat(
      loaded.formattedMessages,
      loaded.currentUser.name,
      loaded.otherUser.name
    )
    res.json(result)
  } catch (error) {
    logger.error('Chat summary error', { error })
    next(error)
  }
}

export const chatSuggestReplyHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const parsed = chatAssistSchema.safeParse(req.body)
    if (!parsed.success) {
      return res.status(400).json({ message: 'Valid connectedId is required' })
    }

    const loaded = await loadAuthorizedChat(parsed.data.connectedId, req.user.id)
    if ('errorStatus' in loaded) {
      return res.status(loaded.errorStatus!).json({ message: loaded.errorMessage })
    }

    const result = await suggestChatReply(
      loaded.formattedMessages,
      loaded.currentUser.name,
      loaded.currentUser.role
    )
    res.json(result)
  } catch (error) {
    logger.error('Chat suggest reply error', { error })
    next(error)
  }
}
