import { api } from './api'

export type AIMode = 'ai' | 'fallback'

export interface RecommendedTutor {
  id: string
  name: string
  skills: string | null
  education: string | null
  bio: string | null
  location: string | null
  profileImage: string | null
  averageRating: number
  totalRatings: number
  matchScore: number
  matchReason: string
}

export interface ChatbotHistoryItem {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatbotResponse {
  reply: string
  suggestNotifyAdmin: boolean
  adminDraftSubject?: string
  adminDraftMessage?: string
  mode: AIMode
}

export const aiApi = {
  async getStatus() {
    const res = await api.get<{ configured: boolean; model: string }>('/ai/status')
    return res.data
  },

  async chatbot(payload: {
    message: string
    history?: ChatbotHistoryItem[]
    imageBase64?: string
    imageMimeType?: string
  }) {
    const res = await api.post<ChatbotResponse>('/ai/chatbot', payload)
    return res.data
  },

  async notifyAdmin(payload: {
    name?: string
    email?: string
    subject: string
    message: string
  }) {
    const res = await api.post<{
      success: boolean
      notifiedAdmins: number
      message: string
    }>('/ai/notify-admin', payload)
    return res.data
  },

  async recommendTutors(payload: {
    postId?: string
    subject?: string
    classLevel?: string
    medium?: string
    fees?: string
    description?: string
    query?: string
    limit?: number
  }) {
    const res = await api.post<{
      recommendations: RecommendedTutor[]
      mode: AIMode
    }>('/ai/recommend-tutors', payload)
    return res.data
  },

  async generatePostDescription(payload: {
    medium?: string
    classLevel?: string
    subject?: string
    fees?: string
    preferableTime?: string
    duration?: string
    notes?: string
  }) {
    const res = await api.post<{ description: string; mode: AIMode }>(
      '/ai/generate-post-description',
      payload
    )
    return res.data
  },

  async generateProposal(postId: string) {
    const res = await api.post<{ proposal: string; mode: AIMode }>(
      '/ai/generate-proposal',
      { postId }
    )
    return res.data
  },

  async summarizeChat(connectedId: string) {
    const res = await api.post<{ summary: string; mode: AIMode }>(
      '/ai/chat-summary',
      { connectedId }
    )
    return res.data
  },

  async suggestChatReply(connectedId: string) {
    const res = await api.post<{ suggestion: string; mode: AIMode }>(
      '/ai/chat-suggest-reply',
      { connectedId }
    )
    return res.data
  }
}
