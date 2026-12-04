'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useGoogleLogin } from '@react-oauth/google'
import { Button } from '@/components/ui/button'
import { FcGoogle } from 'react-icons/fc'
import { showToast } from '@/utils/toastService'
import { useAuth } from '@/context/AuthProvider'
import { api } from '@/_lib/api'

interface GoogleAuthProps {
  role?: 'STUDENT' | 'TEACHER'
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

function GoogleAuthEnabled({ role = 'STUDENT' }: GoogleAuthProps) {
  const [isLoading, setIsLoading] = useState(false)
  const { refreshAuth } = useAuth()
  const router = useRouter()

  const login = useGoogleLogin({
    onSuccess: async (response) => {
      try {
        setIsLoading(true)
        await api.post('auth/google', {
          token: response.access_token,
          role,
        })

        showToast('success', 'Successfully logged in with Google!')
        await refreshAuth()
        router.push('/home')
      } catch (error: any) {
        const message =
          error?.response?.data?.message ||
          (error instanceof Error ? error.message : 'Authentication failed')
        showToast('error', message)
      } finally {
        setIsLoading(false)
      }
    },
    onError: () => {
      showToast('error', 'Google authentication failed')
      setIsLoading(false)
    },
  })

  return (
    <Button
      variant="outline"
      type="button"
      className="w-full bg-white hover:bg-gray-50 text-gray-700 font-medium py-2.5 px-4 border border-gray-300 rounded-lg shadow-sm transition-all duration-200 ease-in-out transform hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
      onClick={() => login()}
      disabled={isLoading}
    >
      <FcGoogle className="mr-2 h-5 w-5" />
      <span className="flex-1">{isLoading ? 'Please wait...' : 'Continue with Google'}</span>
    </Button>
  )
}

export default function GoogleAuth({ role = 'STUDENT' }: GoogleAuthProps) {
  if (!GOOGLE_CLIENT_ID) {
    return (
      <Button
        variant="outline"
        type="button"
        className="w-full bg-white text-gray-400 font-medium py-2.5 px-4 border border-gray-200 rounded-lg cursor-not-allowed"
        onClick={() => showToast('info', 'Google Sign-In is not configured for local development.')}
      >
        <FcGoogle className="mr-2 h-5 w-5 opacity-50" />
        <span className="flex-1">Continue with Google (Not configured)</span>
      </Button>
    )
  }

  return <GoogleAuthEnabled role={role} />
}
