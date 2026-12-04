import { Router } from 'express'
import { aiLimiter } from '../config/rateLimiters'
import { errorHandler } from '../error-hander'
import { authMiddleware, optionalAuth } from '../middlewares/auth'
import { requireRole } from '../middlewares/authorization'
import {
  chatSuggestReplyHandler,
  chatSummaryHandler,
  generatePostDescriptionHandler,
  generateProposalHandler,
  getAdminNotifications,
  getAIStatus,
  markNotificationRead,
  notifyAdminFromChatbot,
  postChatbot,
  recommendTutorsHandler
} from '../controllers/ai'

const aiRoutes: Router = Router()

aiRoutes.use(aiLimiter)

aiRoutes.get('/status', errorHandler(getAIStatus))
aiRoutes.post('/chatbot', optionalAuth, errorHandler(postChatbot))
aiRoutes.post('/notify-admin', optionalAuth, errorHandler(notifyAdminFromChatbot))
aiRoutes.post('/recommend-tutors', optionalAuth, errorHandler(recommendTutorsHandler))

// Authenticated user AI helpers
aiRoutes.post('/generate-post-description', authMiddleware, errorHandler(generatePostDescriptionHandler))
aiRoutes.post('/generate-proposal', authMiddleware, errorHandler(generateProposalHandler))
aiRoutes.post('/chat-summary', authMiddleware, errorHandler(chatSummaryHandler))
aiRoutes.post('/chat-suggest-reply', authMiddleware, errorHandler(chatSuggestReplyHandler))

// Admin notification endpoints for chatbot inquiries
aiRoutes.get('/admin-notifications', authMiddleware, requireRole(['ADMIN']), errorHandler(getAdminNotifications))
aiRoutes.patch('/admin-notifications/:id/read', authMiddleware, requireRole(['ADMIN']), errorHandler(markNotificationRead))

export default aiRoutes
