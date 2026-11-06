import { httpRequest ,type RequestOptions} from '@/lib/http'
import type { CurrentUser, LoginRequest, LoginResponse } from '@/types/auth'

export const login = (data: LoginRequest) =>
  httpRequest<LoginResponse>('/auth/login', data, {
    method: 'POST',
    headers: {
      Authorization: false,
    },
  })

  export const getCurrentUser = (
    options?: Pick<RequestOptions, "signal">,
  ) =>
    httpRequest<CurrentUser>("/auth/me", undefined, options);
