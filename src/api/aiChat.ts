import { httpRequest, type RequestOptions } from '@/lib/http'

import type { PageRequest, PageResponse } from '@/types/common'

import type {
  AiConversationListItem,
  NewChatOrUpdateRequest,
  NewChatResponse,
} from '@/types/aiChat'

// 分页查询conversations
export const getConversationList = (
  data: PageRequest,
  options?: RequestOptions,
) => {
  return httpRequest<PageResponse<AiConversationListItem>>(
    '/aiChat/chatList',
    data,
    {
      ...options,
      method: 'GET',
    },
  )
}

// 创建新conversation
export const newChat = (
  data: NewChatOrUpdateRequest,
  options?: RequestOptions,
) => {
  return httpRequest<NewChatResponse>('/aiChat/newChat', data, {
    ...options,
    method: 'POST',
  })
}

// 修改conversation的title
export const updateTitle = (
  data: NewChatOrUpdateRequest,
  options?: RequestOptions,
) => {
  return httpRequest<string>('/aiChat/updateTitle', data, {
    ...options,
    method: 'PUT',
  })
}
