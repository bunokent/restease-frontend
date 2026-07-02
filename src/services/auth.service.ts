import { api } from "@/lib/axios.ts"
import type { LoginUser, SetupPassword } from "@/types/auth.types.ts"
import { AxiosError } from "axios"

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

export const validateToken = async (token: string) => {
  try {
    await api.get(`/api/auth/validate?token=${token}`);
  } catch (error) {
    throw error as AxiosError;
  }
}

export const submitSetup = async (data: SetupPassword) => {
  try  {
    const response = await api.post('/api/auth/setup', data);

    if (response.status === 200) {
      return response.data;
    }
  } catch(error) {
    throw error as AxiosError;
  }
}


