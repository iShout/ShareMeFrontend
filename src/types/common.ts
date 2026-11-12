export type PageRequest = {
  size: number
  page: number
}

export type PageResponse<T> = {
  items: T[]
  page: number
  size: number
  total: number
  totalPages: number
}
