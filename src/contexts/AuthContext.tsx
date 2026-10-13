import * as React from "react"
import type { AuthContextType, User } from "@/types/auth.types.ts"
import { type ReactNode, useContext, useEffect, useState } from "react"
import { fetchUser } from "@/services/auth.service.ts"
import type { AxiosError } from "axios"

const AuthContext = React.createContext<AuthContextType | null>(null)

interface Props {
  children: ReactNode
}

export const AuthProvider = ({ children }: Props) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const getUser = async () => {
      try {
        const userResponse = await fetchUser()

        setUser(userResponse?.data)
      } catch (error) {
        const axiosError = error as AxiosError

        if (axiosError.status === 401) {
          setUser(null)
        }
      } finally {
        setLoading(false)
      }
    }

    getUser()
  }, [])

  return (
    <AuthContext.Provider value={{ user, setUser, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error("Use Auth must be used within AuthProvider")
  }

  return context
}
