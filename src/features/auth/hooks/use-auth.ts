"use client"
import { AuthContext } from "../context/auth-context"
import { useContext } from "react"

export function useAuth(){
  const context = useContext(AuthContext)

  if (context === null) {
    throw new Error("useAuth 必须在 AuthProvider 内部使用");
  }

  return context
}