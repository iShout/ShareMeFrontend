'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import { login as loginApi, getCurrentUser } from '@/api/auth'
import { createUser, uploadAvatar } from '@/api/user'
import {
  getAccessToken,
  setAccessToken,
  clearAccessToken,
  subscribeSessionInvalidation,
} from '@/lib/auth/token'
import type { LoginRequest } from '@/types/auth'
import type { UserCreateRequest } from '@/types/user'

import { AuthContext } from '../context/auth-context'
import type { AuthContextValue, AuthMode, AuthSession } from '../types'
import { AuthSessionStatus } from '../types'
import { useObjectUrl } from '@/hooks/use-object-url'
import { DEFAULT_AVATAR_URL, loadAvatarBlob } from '../lib/avatar'

type AuthenticatedSession = Extract<
  AuthSession,
  { status: AuthSessionStatus.Authenticated }
>

// 内部保存 Blob，向 Context 提供由 Hook 管理的头像 URL。
type SessionState =
  | Exclude<AuthSession, AuthenticatedSession>
  | (Omit<AuthenticatedSession, 'avatar'> & { avatarBlob: Blob | null })

const UNAUTHENTICATED_SESSION: SessionState = {
  status: AuthSessionStatus.Unauthenticated,
  user: null,
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : '操作失败，请稍后重试'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>({
    status: AuthSessionStatus.Loading,
    user: null,
  })

  const avatarUrl = useObjectUrl(
    session.status === AuthSessionStatus.Authenticated ? session.avatarBlob : null,
  )

  const [mode, setMode] = useState<AuthMode | null>(null)
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)

  // 增加这个值，会重新执行恢复身份的 Effect。
  const [restoreAttempt, setRestoreAttempt] = useState(0)

  // 同步阻止重复提交，不依赖下一次渲染。
  const submittingRef = useRef(false)

  useEffect(
    () => subscribeSessionInvalidation(() => setSession(UNAUTHENTICATED_SESSION)),
    [],
  )

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const token = getAccessToken()
    const isCurrentSession = () => !signal.aborted && token === getAccessToken()
    const restoreSession = token ? getCurrentUser({ signal }) : Promise.resolve(null)

    void restoreSession
      .then(async (user) => {
        if (!isCurrentSession()) return

        if (user) {
          const avatarBlob = await loadAvatarBlob(user.id, signal)
          if (!isCurrentSession()) return
          setSession({
            status: AuthSessionStatus.Authenticated,
            user,
            avatarBlob,
          })
        } else {
          setSession(UNAUTHENTICATED_SESSION)
        }
      })
      .catch((error: unknown) => {
        if (!isCurrentSession()) return

        // 网络故障或服务异常时保留 token，允许重试。
        setSession({
          status: AuthSessionStatus.Error,
          user: null,
          message: getErrorMessage(error),
        })
      })

    return () => {
      controller.abort()
    }
  }, [restoreAttempt])

  function openAuth(nextMode: AuthMode = 'login') {
    if (
      submittingRef.current ||
      session.status === AuthSessionStatus.Loading ||
      session.status === AuthSessionStatus.Authenticated
    ) {
      return
    }

    setNotice('')
    setMode(nextMode)
  }

  function closeAuth() {
    if (submittingRef.current) return

    setMode(null)
    setNotice('')
  }

  async function signIn(data: LoginRequest) {
    if (
      submittingRef.current ||
      session.status === AuthSessionStatus.Loading ||
      session.status === AuthSessionStatus.Authenticated
    ) {
      return
    }

    submittingRef.current = true
    setIsSubmitting(true)
    setNotice('')

    try {
      const result = await loginApi(data)

      // 后续 /auth/me 请求会自动携带这个 token。
      setAccessToken(result.accessToken)

      const user = await getCurrentUser()

      const avatarBlob = await loadAvatarBlob(user.id)
      if (getAccessToken() !== result.accessToken) {
        throw new Error('登录信息已失效，请重新登录')
      }

      setSession({
        status: AuthSessionStatus.Authenticated,
        user,
        avatarBlob,
      })

      setMode(null)
    } catch (error) {
      // 登录流程未完整成功，不留下半完成的登录状态。
      clearAccessToken()

      setSession(UNAUTHENTICATED_SESSION)

      // 全局 Message 显示请求错误，表单组件继续处理字段校验。
      throw error
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  async function signUp(data: UserCreateRequest) {
    if (
      submittingRef.current ||
      session.status === AuthSessionStatus.Loading ||
      session.status === AuthSessionStatus.Authenticated
    ) {
      return
    }

    submittingRef.current = true
    setIsSubmitting(true)

    try {
      await createUser(data)

      // 注册接口只创建账号，不返回登录 token。
      setNotice('注册成功，请使用新账号登录')
      setMode('login')
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  async function changeAvatar(file: File) {
    if (session.status !== AuthSessionStatus.Authenticated || isUploadingAvatar) {
      throw new Error('当前无法上传头像')
    }

    setIsUploadingAvatar(true)
    try {
      const result = await uploadAvatar(file)
      // 上传完成时仍属于原会话，才更新全局头像。
      setSession((current) =>
        current === session ? { ...session, avatarBlob: file } : current,
      )
      return result
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  function logout() {
    if (submittingRef.current || session.status === AuthSessionStatus.Loading) {
      return
    }

    clearAccessToken()

    setSession(UNAUTHENTICATED_SESSION)

    setMode(null)
    setNotice('')
  }

  function retrySession() {
    if (submittingRef.current || session.status !== AuthSessionStatus.Error) {
      return
    }

    setSession({
      status: AuthSessionStatus.Loading,
      user: null,
    })

    setRestoreAttempt((attempt) => attempt + 1)
  }

  const value: AuthContextValue = {
    session:
      session.status === AuthSessionStatus.Authenticated
        ? {
            status: session.status,
            user: session.user,
            avatar: avatarUrl ?? DEFAULT_AVATAR_URL,
          }
        : session,
    mode,
    notice,
    isSubmitting,
    openAuth,
    closeAuth,
    signIn,
    signUp,
    isUploadingAvatar,
    changeAvatar,
    logout,
    retrySession,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
