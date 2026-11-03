import { api } from "@/lib/axios.ts"
import type {
  ChangePasswordForm,
  LoginUser,
  UpdatePasswordForm,
  User,
} from "@/types/auth.types.ts"
import type { Role } from "@/types/hris.type"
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

export const validateToken = async (token: string, tokenType: string) => {
  try {
    await api.get(`/api/auth/validate?token=${token}&token_type=${tokenType}`);
  } catch (error) {
    throw error as AxiosError;
  }
}

export const updatePassword = async (data: UpdatePasswordForm) => {
  try  {
    const response = await api.patch('/api/auth/update-password', data);

    if (response.status === 200) {
      return response.data;
    }
  } catch(error) {
    throw error as AxiosError;
  }
}

export const requestResetPassword = async (data: {email: User['email']}) => {
  try {
    const response = await api.post('api/auth/forgot-password', data);

    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    throw error as AxiosError;
  }
}

export const sendEmailVerification = async (data: {email: User['email']}) => {
  try {
    const response = await api.post('/api/auth/verify-email', data);

    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    throw error as AxiosError;
  }
}

export const switchRole = async (data: { role: Role['id'] }) => {
  try {
    const response = await api.post('/api/auth/switch-role', data);

    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    throw error as AxiosError;
  }
};

export const getUserRoles = async () => {
  try {
    const response = await api.get('/api/auth/user-roles');

    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    throw error as AxiosError;
  }
};

export const changePassword = async (data: ChangePasswordForm) => {
  try {
    const response = await api.patch('/api/auth/change-password', data);

    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    throw error as AxiosError;
  }
};




