import { api } from "@/lib/axios.ts"
import type { LoginUser} from "@/types/auth.types.ts"
import type { AxiosError } from "axios"

export const fetchCsrf = () => {
  return api.get("/sanctum/csrf-cookie")
}

export const login = async (data: LoginUser) => {
  try {
    const response = await api.post('/api/auth/login', data);

    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    throw error as AxiosError;
  }
}

export const logout = async () => {
  try {
    const response = await api.post('/api/auth/logout');

    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    throw error as AxiosError;
  }
}

export const fetchUser = async () => {
  try {
    const response = await api.get('/api/auth/user');

    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    throw error as AxiosError;
  }
}

export const fetchRoles = async () => {
    try {
      const response = await api.get('/api/meta/roles');

      if (response.status === 200) {
        return response.data;
      }
    } catch (error) {
      throw error as AxiosError;
    }
}


