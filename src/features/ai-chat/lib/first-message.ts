function firstMessageKey(conversationId: string) {
  return `shareme.ai-chat.first-message.${conversationId}`
}

export function saveFirstMessage(conversationId: string, content: string) {
  window.sessionStorage.setItem(firstMessageKey(conversationId), content)
}

export function takeFirstMessage(conversationId: string) {
  const key = firstMessageKey(conversationId)
  const content = window.sessionStorage.getItem(key)
  // 取出后删除，避免再次打开详情页时重复发送。
  if (content !== null) window.sessionStorage.removeItem(key)
  return content
}
