import Cookies from 'js-cookie'
import { useEffect } from 'react'

export const CheckAuth = () => {
  useEffect(() => {
    if (!Cookies.get('token')) {
      window.location.href = '/student/signin'
    }
  }, [])
}
