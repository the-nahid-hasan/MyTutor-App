'use client'

import React, { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { aiApi, ChatbotHistoryItem } from '@/_lib/aiApi'
import { getUserData } from '@/utils/cookiesUserData'
import { showToast } from '@/utils/toastService'
import {
  Bot,
  Send,
  X,
  ImagePlus,
  BellRing,
  Sparkles,
  Loader2,
  Trash2,
  CheckCircle2
} from 'lucide-react'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  imagePreview?: string
  suggestNotifyAdmin?: boolean
  adminDraftSubject?: string
  adminDraftMessage?: string
  mode?: 'ai' | 'fallback'
}

const STARTER_PROMPTS = [
  'টিউশন পোস্ট কীভাবে করবো?',
  'সেরা টিউটর কীভাবে খুঁজব?',
  'Explain quadratic formula with an example',
  'অ্যাডমিনকে একটি মেসেজ জানাতে চাই'
]

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'হ্যালো! আমি **MyTutor AI Assistant**। পড়াশোনার প্রশ্ন (টেক্সট বা ছবি), টিউটর খোঁজা, পোস্ট/মিটিং সংক্রান্ত সাহায্য অথবা অ্যাডমিনকে কিছু জানাতে চাইলে আমাকে বলুন!'
    }
  ])
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null)

  // Image attachment state
  const [imageBase64, setImageBase64] = useState<string | null>(null)
  const [imageMimeType, setImageMimeType] = useState<string | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  // Notify admin form state
  const [showNotifyForm, setShowNotifyForm] = useState(false)
  const [notifyName, setNotifyName] = useState('')
  const [notifyEmail, setNotifyEmail] = useState('')
  const [notifySubject, setNotifySubject] = useState('')
  const [notifyMessage, setNotifyMessage] = useState('')
  const [isNotifying, setIsNotifying] = useState(false)
  const [notifySuccess, setNotifySuccess] = useState(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const user = getUserData()
    if (user) {
      if (user.name) setNotifyName(user.name)
      if (user.email) setNotifyEmail(user.email)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || aiConfigured !== null) return
    aiApi
      .getStatus()
      .then((res) => setAiConfigured(res.configured))
      .catch(() => setAiConfigured(false))
  }, [isOpen, aiConfigured])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isOpen, showNotifyForm])

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 4 * 1024 * 1024) {
      showToast('error', 'Image must be under 4MB')
      return
    }

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowed.includes(file.type)) {
      showToast('error', 'Only JPEG, PNG, WebP, or GIF images are supported')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      setImagePreview(result)
      setImageBase64(result)
      setImageMimeType(file.type)
    }
    reader.readAsDataURL(file)
  }

  const clearAttachment = () => {
    setImageBase64(null)
    setImageMimeType(null)
    setImagePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const sendMessage = async (customText?: string) => {
    const textToSend = (customText ?? input).trim()
    if ((!textToSend && !imageBase64) || isSending) return

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend || 'Please help me solve this image.',
      imagePreview: imagePreview || undefined
    }

    const history: ChatbotHistoryItem[] = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }))

    setMessages((prev) => [...prev, userMsg])
    if (!customText) setInput('')
    const attachedBase64 = imageBase64
    const attachedMime = imageMimeType
    clearAttachment()
    setIsSending(true)

    try {
      const res = await aiApi.chatbot({
        message: userMsg.content,
        history,
        imageBase64: attachedBase64 || undefined,
        imageMimeType: attachedMime || undefined
      })

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        suggestNotifyAdmin: res.suggestNotifyAdmin,
        adminDraftSubject: res.adminDraftSubject,
        adminDraftMessage: res.adminDraftMessage,
        mode: res.mode
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch (error) {
      console.error('Chatbot error:', error)
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'দুঃখিত, এই মুহূর্তে উত্তর দিতে সমস্যা হচ্ছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা অ্যাডমিনকে মেসেজ পাঠান।',
          suggestNotifyAdmin: true,
          adminDraftSubject: 'Chatbot Support Inquiry',
          adminDraftMessage: userMsg.content
        }
      ])
    } finally {
      setIsSending(false)
    }
  }

  const openNotifyFormWithDraft = (subject?: string, msg?: string) => {
    setNotifySubject(subject || 'MyTutor Support / Inquiry')
    setNotifyMessage(msg || '')
    setNotifySuccess(false)
    setShowNotifyForm(true)
  }

  const handleNotifyAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!notifySubject.trim() || !notifyMessage.trim()) {
      showToast('error', 'Subject and message are required')
      return
    }
    setIsNotifying(true)
    try {
      await aiApi.notifyAdmin({
        name: notifyName.trim() || undefined,
        email: notifyEmail.trim() || undefined,
        subject: notifySubject.trim(),
        message: notifyMessage.trim()
      })
      setNotifySuccess(true)
      showToast('success', 'Admin has been notified!')
      setMessages((prev) => [
        ...prev,
        {
          id: `notify-done-${Date.now()}`,
          role: 'assistant',
          content:
            '✅ আপনার বার্তাটি সফলভাবে প্ল্যাটফর্ম **Admin**-এর কাছে পাঠানো হয়েছে। প্রয়োজনে অ্যাডমিন আপনার সাথে যোগাযোগ করবেন।'
        }
      ])
      setTimeout(() => {
        setShowNotifyForm(false)
        setNotifySuccess(false)
      }, 1200)
    } catch (error) {
      console.error('Notify admin failed:', error)
      showToast('error', 'Failed to notify admin. Please try again.')
    } finally {
      setIsNotifying(false)
    }
  }

  return (
    <div className='fixed bottom-5 right-5 z-50'>
      {/* Floating Chat Panel */}
      {isOpen && (
        <div className='mb-3 w-[92vw] sm:w-[400px] h-[540px] max-h-[80vh] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden'>
          {/* Header */}
          <div className='bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 text-white px-4 py-3 flex items-center justify-between'>
            <div className='flex items-center gap-2.5'>
              <div className='w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center'>
                <Bot className='w-5 h-5' />
              </div>
              <div>
                <h3 className='font-bold text-sm leading-tight flex items-center gap-1.5'>
                  MyTutor AI Assistant
                  <Sparkles className='w-3.5 h-3.5 text-amber-300' />
                </h3>
                <p className='text-[11px] text-indigo-100'>
                  {aiConfigured
                    ? 'Gemini AI • Study & Platform Help'
                    : 'Smart Assistant • Study & Support'}
                </p>
              </div>
            </div>

            <div className='flex items-center gap-1'>
              <button
                type='button'
                onClick={() => openNotifyFormWithDraft()}
                title='Notify Admin / Owner'
                className='p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition-colors text-xs flex items-center gap-1'
              >
                <BellRing className='w-3.5 h-3.5' />
                <span className='hidden sm:inline'>Admin</span>
              </button>
              <button
                type='button'
                onClick={() => setIsOpen(false)}
                aria-label='Close AI Chatbot'
                className='p-1.5 rounded-lg hover:bg-white/20 transition-colors'
              >
                <X className='w-4 h-4' />
              </button>
            </div>
          </div>

          {/* Notify Admin Drawer */}
          {showNotifyForm ? (
            <form
              onSubmit={handleNotifyAdminSubmit}
              className='flex-1 p-4 overflow-y-auto space-y-3 bg-gray-50 dark:bg-gray-800/60'
            >
              <div className='flex items-center justify-between'>
                <h4 className='font-bold text-sm text-gray-900 dark:text-gray-100 flex items-center gap-1.5'>
                  <BellRing className='w-4 h-4 text-indigo-600' />
                  Notify Admin / Owner
                </h4>
                <button
                  type='button'
                  onClick={() => setShowNotifyForm(false)}
                  className='text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                >
                  Back to Chat
                </button>
              </div>
              <p className='text-xs text-gray-600 dark:text-gray-400'>
                কোনো সমস্যা, অভিযোগ বা জরুরি প্রয়োজন থাকলে নিচের ফর্মের মাধ্যমে সরাসরি অ্যাডমিনকে জানান।
              </p>

              <div className='grid grid-cols-2 gap-2'>
                <input
                  type='text'
                  value={notifyName}
                  onChange={(e) => setNotifyName(e.target.value)}
                  placeholder='Your Name'
                  className='px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                />
                <input
                  type='email'
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  placeholder='Your Email (optional)'
                  className='px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                />
              </div>

              <input
                type='text'
                value={notifySubject}
                onChange={(e) => setNotifySubject(e.target.value)}
                placeholder='Subject (e.g., Payment issue / Account help)'
                required
                className='w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100'
              />

              <textarea
                value={notifyMessage}
                onChange={(e) => setNotifyMessage(e.target.value)}
                placeholder='Write your message for the Admin...'
                rows={5}
                required
                className='w-full px-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 resize-none'
              />

              <button
                type='submit'
                disabled={isNotifying || notifySuccess}
                className='w-full py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 flex items-center justify-center gap-2'
              >
                {notifySuccess ? (
                  <>
                    <CheckCircle2 className='w-4 h-4' /> Sent to Admin!
                  </>
                ) : isNotifying ? (
                  <>
                    <Loader2 className='w-4 h-4 animate-spin' /> Sending...
                  </>
                ) : (
                  <>Send Notification to Admin</>
                )}
              </button>
            </form>
          ) : (
            <>
              {/* Messages */}
              <div className='flex-1 p-3.5 overflow-y-auto space-y-3 bg-gray-50 dark:bg-gray-950/40'>
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap shadow-sm ${
                        msg.role === 'user'
                          ? 'bg-indigo-600 text-white rounded-br-sm'
                          : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 border border-gray-200 dark:border-gray-700 rounded-bl-sm'
                      }`}
                    >
                      {msg.imagePreview && (
                        <Image
                          src={msg.imagePreview}
                          alt='Attached question'
                          width={240}
                          height={160}
                          unoptimized
                          className='max-h-40 w-auto rounded-lg mb-2 object-contain'
                        />
                      )}
                      {msg.content}

                      {msg.suggestNotifyAdmin && msg.role === 'assistant' && (
                        <div className='mt-2.5 pt-2 border-t border-gray-200 dark:border-gray-700'>
                          <button
                            type='button'
                            onClick={() =>
                              openNotifyFormWithDraft(
                                msg.adminDraftSubject,
                                msg.adminDraftMessage
                              )
                            }
                            className='w-full py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors'
                          >
                            <BellRing className='w-3.5 h-3.5' />
                            অ্যাডমিনকে জানান (Notify Admin)
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isSending && (
                  <div className='flex items-start'>
                    <div className='bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl px-3.5 py-2.5 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2'>
                      <Loader2 className='w-3.5 h-3.5 animate-spin text-indigo-600' />
                      Thinking...
                    </div>
                  </div>
                )}

                {messages.length <= 1 && (
                  <div className='pt-1 flex flex-wrap gap-1.5'>
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type='button'
                        onClick={() => sendMessage(prompt)}
                        className='text-[11px] px-2.5 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition-colors text-left'
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Image Preview Strip */}
              {imagePreview && (
                <div className='px-3 py-2 bg-gray-100 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    <Image
                      src={imagePreview}
                      alt='Preview'
                      width={40}
                      height={40}
                      unoptimized
                      className='w-10 h-10 rounded object-cover border border-gray-300'
                    />
                    <span className='text-xs text-gray-600 dark:text-gray-300'>
                      Image attached
                    </span>
                  </div>
                  <button
                    type='button'
                    onClick={clearAttachment}
                    className='p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded'
                  >
                    <Trash2 className='w-4 h-4' />
                  </button>
                </div>
              )}

              {/* Input Footer */}
              <div className='p-2.5 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex items-center gap-1.5'>
                <input
                  ref={fileInputRef}
                  type='file'
                  accept='image/jpeg,image/png,image/webp,image/gif'
                  onChange={handleImageSelect}
                  className='hidden'
                />
                <button
                  type='button'
                  onClick={() => fileInputRef.current?.click()}
                  title='Attach problem image'
                  className='p-2 text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors'
                >
                  <ImagePlus className='w-4 h-4' />
                </button>
                <input
                  type='text'
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      sendMessage()
                    }
                  }}
                  placeholder='Ask study or MyTutor help...'
                  disabled={isSending}
                  className='flex-1 px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500'
                />
                <button
                  type='button'
                  onClick={() => sendMessage()}
                  disabled={isSending || (!input.trim() && !imageBase64)}
                  className='p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 transition-colors'
                >
                  <Send className='w-4 h-4' />
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type='button'
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label='Toggle MyTutor AI Chatbot'
        className='ml-auto flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 text-white font-semibold text-sm shadow-xl hover:shadow-2xl transition-all duration-200'
      >
        <Bot className='w-5 h-5' />
        <span>{isOpen ? 'Close AI' : 'AI Assistant'}</span>
      </button>
    </div>
  )
}
