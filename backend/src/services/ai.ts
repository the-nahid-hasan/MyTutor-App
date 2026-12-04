import { GoogleGenAI } from '@google/genai'
import { GEMINI_API_KEY, GEMINI_MODEL } from '../secrets'
import { createLogger } from './logger'

const logger = createLogger('ai-service')

export type AIMode = 'ai' | 'fallback'

export interface TutorCandidate {
  id: string
  name: string
  skills: string | null
  education: string | null
  bio: string | null
  location: string | null
  profileImage: string | null
  averageRating: number
  totalRatings: number
}

export interface TutorRecommendation {
  tutorId: string
  score: number
  reason: string
}

export interface ChatbotHistoryItem {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatbotRequest {
  message: string
  history?: ChatbotHistoryItem[]
  imageBase64?: string
  imageMimeType?: string
  userContext?: {
    id?: string
    name?: string
    role?: string
    grade?: string
  } | null
}

export interface ChatbotResponse {
  reply: string
  suggestNotifyAdmin: boolean
  adminDraftSubject?: string
  adminDraftMessage?: string
  mode: AIMode
}

export interface ChatMessageInput {
  senderName: string
  senderId: string
  message: string
  type: string
  createdAt: Date | string
}

let genAIClient: GoogleGenAI | null = null

export function isAIConfigured(): boolean {
  return Boolean(GEMINI_API_KEY && GEMINI_API_KEY.trim().length > 10)
}

function getClient(): GoogleGenAI | null {
  if (!isAIConfigured()) return null
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({ apiKey: GEMINI_API_KEY.trim() })
  }
  return genAIClient
}

function safeJsonParse<T>(raw: string): T | null {
  if (!raw) return null
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  try {
    return JSON.parse(cleaned) as T
  } catch {
    const firstBrace = cleaned.indexOf('{')
    const lastBrace = cleaned.lastIndexOf('}')
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T
      } catch {
        return null
      }
    }
    return null
  }
}

const STOPWORDS = new Set([
  'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'have',
  'in', 'is', 'it', 'looking', 'need', 'of', 'on', 'or', 'our', 'student',
  'students', 'teach', 'teaching', 'that', 'the', 'this', 'to', 'tutor',
  'tutors', 'want', 'will', 'with', 'would', 'you', 'your', 'class', 'level'
])

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[#,_/\-.:;!?()]+/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token))
}

function heuristicRecommendTutors(
  criteriaText: string,
  tutors: TutorCandidate[],
  limit: number = 5
): TutorRecommendation[] {
  const tokens = tokenize(criteriaText)

  const scored = tutors.map((tutor) => {
    const skillsText = (tutor.skills || '').replace(/#/g, ' ').toLowerCase()
    const educationText = (tutor.education || '').replace(/#/g, ' ').toLowerCase()
    const bioText = (tutor.bio || '').toLowerCase()
    const locationText = (tutor.location || '').toLowerCase()
    const nameText = (tutor.name || '').toLowerCase()

    let matchPoints = 0
    const matchedKeywords: string[] = []

    for (const token of tokens) {
      if (skillsText.includes(token)) {
        matchPoints += 25
        matchedKeywords.push(token)
      } else if (educationText.includes(token) || bioText.includes(token)) {
        matchPoints += 15
        matchedKeywords.push(token)
      } else if (locationText.includes(token) || nameText.includes(token)) {
        matchPoints += 10
        matchedKeywords.push(token)
      }
    }

    const ratingBonus = Math.round((tutor.averageRating || 0) * 4)
    const reviewBonus = Math.min(tutor.totalRatings || 0, 10)
    const rawScore = Math.min(98, Math.max(35, 35 + matchPoints + ratingBonus + reviewBonus))

    const uniqueMatches = Array.from(new Set(matchedKeywords)).slice(0, 4)
    const reasonParts: string[] = []
    if (uniqueMatches.length > 0) {
      reasonParts.push(`Matches: ${uniqueMatches.join(', ')}`)
    }
    if (tutor.averageRating > 0) {
      reasonParts.push(`Rated ${tutor.averageRating.toFixed(1)}★ (${tutor.totalRatings} reviews)`)
    }
    if (tutor.skills) {
      const topSkills = tutor.skills.split(/[#|,]+/).map(s => s.trim()).filter(Boolean).slice(0, 3).join(', ')
      if (topSkills) reasonParts.push(`Skills: ${topSkills}`)
    }

    return {
      tutorId: tutor.id,
      score: rawScore,
      reason: reasonParts.length > 0 ? reasonParts.join(' • ') : 'Verified teacher profile on MyTutor'
    }
  })

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

export async function recommendTutors(
  criteria: {
    subject?: string
    classLevel?: string
    medium?: string
    fees?: string
    description?: string
    query?: string
  },
  tutors: TutorCandidate[],
  limit: number = 5
): Promise<{ recommendations: TutorRecommendation[]; mode: AIMode }> {
  if (tutors.length === 0) {
    return { recommendations: [], mode: 'fallback' }
  }

  const criteriaText = [
    criteria.query,
    criteria.subject,
    criteria.classLevel,
    criteria.medium,
    criteria.description,
    criteria.fees ? `budget ${criteria.fees}` : ''
  ]
    .filter(Boolean)
    .join(' ')

  const client = getClient()
  if (!client) {
    return {
      recommendations: heuristicRecommendTutors(criteriaText, tutors, limit),
      mode: 'fallback'
    }
  }

  try {
    const compactTutors = tutors.slice(0, 40).map((t) => ({
      id: t.id,
      name: t.name,
      skills: t.skills ? t.skills.split(/[#|,]+/).map(s => s.trim()).filter(Boolean) : [],
      education: t.education ? t.education.split(/[#|]+/).map(s => s.trim()).filter(Boolean) : [],
      bio: t.bio ? t.bio.slice(0, 180) : '',
      location: t.location || '',
      averageRating: Number((t.averageRating || 0).toFixed(2)),
      totalRatings: t.totalRatings || 0
    }))

    const prompt = `You are a smart tutor matching assistant for MyTutor (a tutoring platform in Bangladesh).
Given the student's requirement and the list of tutors, pick the top ${Math.min(limit, compactTutors.length)} best-matching tutors.

Student requirement:
${JSON.stringify(criteria)}

Available tutors:
${JSON.stringify(compactTutors)}

Return ONLY valid JSON matching this exact structure:
{
  "recommendations": [
    {
      "tutorId": "exact tutor id from input",
      "score": 92,
      "reason": "Concise 1-sentence reason why this tutor fits (max 140 chars)"
    }
  ]
}`

    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2
      }
    })

    const parsed = safeJsonParse<{ recommendations?: TutorRecommendation[] }>(response.text || '')
    const validIds = new Set(tutors.map((t) => t.id))

    if (parsed?.recommendations && Array.isArray(parsed.recommendations)) {
      const cleaned = parsed.recommendations
        .filter((item) => item && typeof item.tutorId === 'string' && validIds.has(item.tutorId))
        .slice(0, limit)
        .map((item) => ({
          tutorId: item.tutorId,
          score: Math.min(100, Math.max(1, Math.round(Number(item.score) || 70))),
          reason: String(item.reason || 'Good subject and profile match').slice(0, 180)
        }))

      if (cleaned.length > 0) {
        return { recommendations: cleaned, mode: 'ai' }
      }
    }
  } catch (error) {
    logger.warn('Gemini tutor recommendation failed, using heuristic fallback', { error })
  }

  return {
    recommendations: heuristicRecommendTutors(criteriaText, tutors, limit),
    mode: 'fallback'
  }
}

export async function generatePostDescription(input: {
  medium?: string
  classLevel?: string
  subject?: string
  fees?: string
  preferableTime?: string
  duration?: string
  notes?: string
}): Promise<{ description: string; mode: AIMode }> {
  const client = getClient()

  const buildFallback = () => {
    const subject = input.subject || 'selected subject'
    const cls = input.classLevel || 'my current class'
    const medium = input.medium || 'preferred medium'
    const feePart = input.fees ? ` Budget is around ${input.fees} BDT.` : ''
    const timePart = input.preferableTime ? ` Preferred time: ${input.preferableTime}.` : ''
    const extra = input.notes ? ` Focus areas: ${input.notes}.` : ''
    return `Looking for an experienced and patient ${subject} tutor for ${cls} (${medium}). Need clear concept building, regular problem solving, and exam preparation support.${extra}${timePart}${feePart}`.slice(0, 480)
  }

  if (!client) {
    return { description: buildFallback(), mode: 'fallback' }
  }

  try {
    const prompt = `Write a clear, polite, and specific tuition post description (strictly under 450 characters, plain text, no markdown bullets or quotes) for a student looking for a tutor on MyTutor.
Details:
- Medium: ${input.medium || 'Not specified'}
- Class: ${input.classLevel || 'Not specified'}
- Subject: ${input.subject || 'Not specified'}
- Budget/Fees: ${input.fees ? `${input.fees} BDT` : 'Negotiable'}
- Preferred Time: ${input.preferableTime || 'Flexible'}
- Session Duration: ${input.duration ? `${input.duration} mins` : 'Flexible'}
- Extra notes from student: ${input.notes || 'None'}

Make it welcoming for qualified tutors and mention goals like concept clarity and exam prep.`

    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: { temperature: 0.6 }
    })

    const text = (response.text || '').trim().replace(/^["']|["']$/g, '')
    if (text) {
      return { description: text.slice(0, 480), mode: 'ai' }
    }
  } catch (error) {
    logger.warn('Gemini post description generation failed, using fallback', { error })
  }

  return { description: buildFallback(), mode: 'fallback' }
}

export async function generateProposalComment(input: {
  post: {
    subject: string
    classLevel: string
    medium: string
    fees?: string
    description?: string
    preferableTime?: string
  }
  tutor: {
    name: string
    skills?: string | null
    education?: string | null
    bio?: string | null
  }
}): Promise<{ proposal: string; mode: AIMode }> {
  const client = getClient()

  const buildFallback = () => {
    const edu = input.tutor.education ? input.tutor.education.split('#').filter(Boolean)[0] : ''
    const skills = input.tutor.skills ? input.tutor.skills.split('#').filter(Boolean).slice(0, 3).join(', ') : input.post.subject
    const eduText = edu ? ` with a background in ${edu}` : ''
    return `Hello! I am ${input.tutor.name}${eduText}. I specialize in ${skills} and would love to teach ${input.post.subject} for ${input.post.classLevel} (${input.post.medium}). I focus on clear fundamentals, interactive practice, and regular progress checks. Let's connect in chat to discuss your goals!`.slice(0, 480)
  }

  if (!client) {
    return { proposal: buildFallback(), mode: 'fallback' }
  }

  try {
    const prompt = `Write a concise, trustworthy tutor application message (2-4 sentences, under 450 characters, plain text) from a teacher applying to a student's tuition post on MyTutor.

Tuition Post:
- Subject: ${input.post.subject}
- Class: ${input.post.classLevel}
- Medium: ${input.post.medium}
- Fees: ${input.post.fees || 'Not specified'}
- Description: ${input.post.description || 'Not specified'}

Tutor Profile:
- Name: ${input.tutor.name}
- Education: ${input.tutor.education ? input.tutor.education.replace(/#/g, ', ') : 'Not specified'}
- Skills: ${input.tutor.skills ? input.tutor.skills.replace(/#/g, ', ') : 'Not specified'}
- Bio: ${input.tutor.bio || 'Not specified'}

Keep it warm, specific to the subject, and invite the student to chat or schedule a class.`

    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: { temperature: 0.6 }
    })

    const text = (response.text || '').trim().replace(/^["']|["']$/g, '')
    if (text) {
      return { proposal: text.slice(0, 480), mode: 'ai' }
    }
  } catch (error) {
    logger.warn('Gemini proposal generation failed, using fallback', { error })
  }

  return { proposal: buildFallback(), mode: 'fallback' }
}

function detectEscalationIntent(text: string): boolean {
  const lower = text.toLowerCase()
  const keywords = [
    'admin', 'owner', 'support', 'complaint', 'report', 'problem', 'issue',
    'bug', 'payment failed', 'refund', 'scam', 'help me contact', 'notify',
    'অ্যাডমিন', 'এডমিন', 'অভিযোগ', 'সমস্যা', 'রিপোর্ট', 'জানাতে', 'জানাও', 'মালিক', 'পেমেন্ট সমস্যা'
  ]
  return keywords.some((kw) => lower.includes(kw))
}

function fallbackChatbotReply(req: ChatbotRequest): ChatbotResponse {
  const msg = req.message.trim()
  const lower = msg.toLowerCase()
  const isBangla = /[\u0980-\u09FF]/.test(msg)
  const needsAdmin = detectEscalationIntent(msg)

  if (needsAdmin) {
    return {
      reply: isBangla
        ? 'আপনার বার্তা বা সমস্যাটি অ্যাডমিন/মালিকের কাছে পৌঁছে দেওয়ার জন্য নিচের **"অ্যাডমিনকে জানান (Notify Admin)"** বাটনে ক্লিক করুন। আমি আপনার জন্য একটি ড্রাফট তৈরি করে দিয়েছি—আপনি চাইলে তা সম্পাদনা করে সরাসরি পাঠাতে পারেন।'
        : 'It looks like you want to reach the platform Admin/Owner or report an issue. Please click **"Notify Admin"** below—I have prepared a draft message for you that will notify the admin directly.',
      suggestNotifyAdmin: true,
      adminDraftSubject: isBangla ? 'MyTutor সহায়তা / ইউজার বার্তা' : 'MyTutor User Inquiry / Support Request',
      adminDraftMessage: msg,
      mode: 'fallback'
    }
  }

  if (req.imageBase64) {
    return {
      reply: isBangla
        ? 'ছবি বিশ্লেষণ করে পড়াশোনার প্রশ্ন সমাধান করতে ব্যাকএন্ডে `GEMINI_API_KEY` সেট করা প্রয়োজন। তবে আপনার প্রশ্নটি টেক্সট আকারে লিখলে আমি MyTutor-এর ব্যবহার ও গাইডলাইন সম্পর্কে সাহায্য করতে পারি, অথবা প্রয়োজনে অ্যাডমিনকে মেসেজ পাঠাতে পারেন।'
        : 'Image-based problem solving requires `GEMINI_API_KEY` to be configured on the backend server. In the meantime, you can ask platform questions here or notify the Admin if you need direct assistance.',
      suggestNotifyAdmin: false,
      mode: 'fallback'
    }
  }

  if (lower.includes('post') || lower.includes('পোস্ট') || lower.includes('tuition')) {
    return {
      reply: isBangla
        ? 'টিউশন পোস্ট করতে: ১) Student হিসেবে লগইন করুন, ২) নেভিগেশন মেনু থেকে **Create Post** (`/create-post`) এ যান, ৩) Medium, Class, Subject, Fees, Time ও Description পূরণ করে সাবমিট করুন। আপনার পোস্টে টিউটররা আবেদন করলে তাদের প্রোফাইল ও AI ম্যাচিং স্কোর দেখতে পারবেন।'
        : 'To create a tuition post: 1) Sign in as a Student, 2) Go to **Create Post** (`/create-post`), 3) Select Medium, Class, Subject, Fees, Time, and use the **"Generate with AI"** button for your description, then submit. Interested tutors will appear on your post page.',
      suggestNotifyAdmin: false,
      mode: 'fallback'
    }
  }

  if (lower.includes('tutor') || lower.includes('teacher') || lower.includes('টিউটর') || lower.includes('শিক্ষক')) {
    return {
      reply: isBangla
        ? 'টিউটর খুঁজতে **Tutors** (`/tutors`) পেজে যান। সেখানে আপনি নাম, স্কিল, রেটিং ছাড়াও **Smart AI Search** দিয়ে আপনার প্রয়োজন লিখে সেরা টিউটর খুঁজে সরাসরি চ্যাট শুরু করতে পারবেন।'
        : 'Visit the **Tutors** (`/tutors`) page to browse verified teachers. You can filter by name, skill, and rating, or use **Smart AI Search** to describe your learning needs and find top matches.',
      suggestNotifyAdmin: false,
      mode: 'fallback'
    }
  }

  if (lower.includes('meeting') || lower.includes('class') || lower.includes('payment') || lower.includes('pay') || lower.includes('মিটিং') || lower.includes('পেমেন্ট')) {
    return {
      reply: isBangla
        ? 'ক্লাস ও পেমেন্টের নিয়ম: আপনার পোস্টে কোনো টিউটরের আবেদন পছন্দ হলে **Create Meeting** এ ক্লিক করে SSLCommerz-এর মাধ্যমে পেমেন্ট সম্পন্ন করুন। পেমেন্ট সফল হলে লাইভ মিটিং শিডিউল হয়ে যাবে এবং নির্ধারিত সময়ে ভিডিও + হোয়াইটবোর্ড ক্লাসরুমে জয়েন করতে পারবেন।'
        : 'For classes & payments: On your post detail page, click **Create Meeting** next to an interested tutor to complete payment via SSLCommerz. Once confirmed, your live video + whiteboard class is scheduled under **Meetings**.',
      suggestNotifyAdmin: false,
      mode: 'fallback'
    }
  }

  return {
    reply: isBangla
      ? 'হ্যালো! আমি **MyTutor AI Assistant**। আমি আপনাকে প্ল্যাটফর্ম ব্যবহার (পোস্ট তৈরি, টিউটর খোঁজা, চ্যাট, মিটিং, পেমেন্ট), পড়াশোনার প্রশ্ন সমাধানে সাহায্য করতে পারি, এবং আপনার কোনো জরুরি বিষয় থাকলে অ্যাডমিনকে জানাতে পারি। *(দ্রষ্টব্য: পূর্ণাঙ্গ AI পড়াশোনার সমাধানের জন্য ব্যাকএন্ড `.env`-এ `GEMINI_API_KEY` যোগ করুন।)*'
      : 'Hello! I am the **MyTutor AI Assistant**. I can help you navigate MyTutor (creating posts, finding tutors, chat, meetings, payments), assist with study questions, or notify the Admin if you need human support. *(Note: Add `GEMINI_API_KEY` in backend `.env` to enable full Gemini LLM study & image solving.)*',
    suggestNotifyAdmin: false,
    mode: 'fallback'
  }
}

export async function chatbotReply(req: ChatbotRequest): Promise<ChatbotResponse> {
  const client = getClient()
  if (!client) {
    return fallbackChatbotReply(req)
  }

  try {
    const userInfoLine = req.userContext?.name
      ? `Current user: ${req.userContext.name} (Role: ${req.userContext.role || 'VISITOR'}${req.userContext.grade ? `, Grade: ${req.userContext.grade}` : ''}).`
      : 'Current user: Guest / Visitor.'

    const systemInstruction = `You are "MyTutor AI", a friendly, accurate bilingual (Bangla & English) AI Assistant built into the MyTutor-App platform.
${userInfoLine}

About MyTutor-App:
- Students post tuition requirements at /create-post (medium, class, subject, fees, preferable time/date, description).
- Students discover teachers at /tutors (with Smart AI Search, skill/rating filters) and review interested teachers on /post/[id].
- Students and teachers chat in real time at /chats (supports text, images, AI Summarize, AI Suggest Reply).
- Booking a tutor triggers SSLCommerz payment; after payment, a live ZegoCloud + SuperBoard whiteboard class is scheduled under /meeting and /meeting-room/[id].
- Users can rate & review tutors after classes.

Your responsibilities:
1. Answer study/homework questions (Math, Physics, Chemistry, Biology, English, Bangla, ICT, etc.) clearly, step-by-step, and encourage learning. If an image is attached, carefully read and solve/explain what is in the image.
2. Guide users on using MyTutor-App features accurately.
3. If the user wants to inform/contact the app owner or admin, report a bug/payment issue/misconduct, or needs manual admin intervention, set "suggestNotifyAdmin": true and provide a short "adminDraftSubject" and "adminDraftMessage" summarizing what should be sent to the admin.
4. Reply in the same language as the user (Bangla if they write in Bangla/Banglish, English if in English).

Return ONLY valid JSON matching this schema:
{
  "reply": "Your helpful response (can use clean markdown)",
  "suggestNotifyAdmin": false,
  "adminDraftSubject": "",
  "adminDraftMessage": ""
}`

    const historyText = (req.history || [])
      .slice(-8)
      .map((item) => `${item.role === 'user' ? 'User' : 'Assistant'}: ${item.content}`)
      .join('\n')

    const textPrompt = historyText
      ? `Recent conversation:\n${historyText}\n\nLatest user message:\n${req.message}`
      : req.message

    const parts: any[] = [{ text: textPrompt }]
    if (req.imageBase64 && req.imageMimeType) {
      parts.push({
        inlineData: {
          data: req.imageBase64,
          mimeType: req.imageMimeType
        }
      })
    }

    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: 'user', parts }],
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.4
      }
    })

    const parsed = safeJsonParse<{
      reply?: string
      suggestNotifyAdmin?: boolean
      adminDraftSubject?: string
      adminDraftMessage?: string
    }>(response.text || '')

    if (parsed?.reply) {
      const autoEscalate = Boolean(parsed.suggestNotifyAdmin) || detectEscalationIntent(req.message)
      return {
        reply: parsed.reply,
        suggestNotifyAdmin: autoEscalate,
        adminDraftSubject: parsed.adminDraftSubject || (autoEscalate ? 'MyTutor User Support Request' : undefined),
        adminDraftMessage: parsed.adminDraftMessage || (autoEscalate ? req.message : undefined),
        mode: 'ai'
      }
    }

    if (response.text) {
      const autoEscalate = detectEscalationIntent(req.message)
      return {
        reply: response.text,
        suggestNotifyAdmin: autoEscalate,
        adminDraftSubject: autoEscalate ? 'MyTutor User Support Request' : undefined,
        adminDraftMessage: autoEscalate ? req.message : undefined,
        mode: 'ai'
      }
    }
  } catch (error) {
    logger.warn('Gemini chatbot reply failed, using fallback', { error })
  }

  return fallbackChatbotReply(req)
}

export async function summarizeChat(
  messages: ChatMessageInput[],
  currentUserName: string,
  otherUserName: string
): Promise<{ summary: string; mode: AIMode }> {
  if (messages.length === 0) {
    return { summary: 'No messages in this conversation yet.', mode: 'fallback' }
  }

  const client = getClient()
  const recent = messages.slice(-30)

  const buildFallback = () => {
    const textMessages = recent.filter((m) => m.type === 'text' && m.message)
    const imageCount = recent.filter((m) => m.type === 'image').length
    const lastMsg = recent[recent.length - 1]
    return [
      `Conversation between ${currentUserName} and ${otherUserName} (${recent.length} recent messages${imageCount ? `, ${imageCount} image(s)` : ''}).`,
      textMessages.length > 0
        ? `Latest message (${lastMsg.senderName}): "${lastMsg.message.slice(0, 140)}"`
        : 'Recent activity consists of shared images.'
    ].join('\n')
  }

  if (!client) {
    return { summary: buildFallback(), mode: 'fallback' }
  }

  try {
    const transcript = recent
      .map((m) => `${m.senderName}: ${m.type === 'image' ? '[Shared an image]' : m.message}`)
      .join('\n')

    const prompt = `Summarize this tutoring chat between ${currentUserName} and ${otherUserName} in 3-4 concise bullet points (topics discussed, agreed schedule/fees if any, and next steps). Keep it under 120 words.\n\nTranscript:\n${transcript}`

    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: { temperature: 0.3 }
    })

    const text = (response.text || '').trim()
    if (text) {
      return { summary: text, mode: 'ai' }
    }
  } catch (error) {
    logger.warn('Gemini chat summary failed, using fallback', { error })
  }

  return { summary: buildFallback(), mode: 'fallback' }
}

export async function suggestChatReply(
  messages: ChatMessageInput[],
  currentUserName: string,
  currentUserRole: string
): Promise<{ suggestion: string; mode: AIMode }> {
  const client = getClient()

  const buildFallback = () => {
    const last = messages[messages.length - 1]
    if (!last) {
      return `Hello! I'm ${currentUserName}. Let's discuss the tuition schedule and syllabus.`
    }
    return currentUserRole === 'TEACHER'
      ? 'Thanks for the update! That works well for me. Would you like to schedule our next session?'
      : 'Thank you for letting me know! Could you please share your available time slots for the class?'
  }

  if (!client) {
    return { suggestion: buildFallback(), mode: 'fallback' }
  }

  try {
    const transcript = messages
      .slice(-15)
      .map((m) => `${m.senderName}: ${m.type === 'image' ? '[Shared an image]' : m.message}`)
      .join('\n')

    const prompt = `You are helping ${currentUserName} (Role: ${currentUserRole}) write a polite, natural next reply in a tutoring chat on MyTutor.
Write ONLY 1 short reply (1-2 sentences, plain text, no quotes), matching the language (Bangla or English) of the recent messages.

Recent messages:
${transcript || '(No prior messages yet)'}`

    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: { temperature: 0.5 }
    })

    const text = (response.text || '').trim().replace(/^["']|["']$/g, '')
    if (text) {
      return { suggestion: text, mode: 'ai' }
    }
  } catch (error) {
    logger.warn('Gemini suggest reply failed, using fallback', { error })
  }

  return { suggestion: buildFallback(), mode: 'fallback' }
}
