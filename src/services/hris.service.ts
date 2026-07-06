import type { AxiosError } from "axios"
import { api } from "@/lib/axios.ts"
import type { CreateEmployee, EditEmployee } from "@/types/hris.type.ts"

export const fetchEmployees = async () => {
  try{
    const response =  await api.get('/api/employees');

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError;
  }
}

export const fetchEmployee = async (id: string) => {
  try {
    const response = await api.get(`/api/employees/${id}`);

    if (response.status === 200) {
      return response.data
    }
  } catch (error) {
    throw error as AxiosError;
  }
}

export const fetchRolePermissions = async () => {
  try {
    const response = await api.get('/api/meta/role-permissions');

    if (response.status === 200) {
      return response.data;
    }
  } catch (errors) {
    throw errors as AxiosError;
  }
}

export const createEmployee = async(data: CreateEmployee) => {
  try {
    const response = await api.post('/api/employees/create', data);

    if (response.status === 201) {
      return response.data;
    }
  } catch (error) {
    throw error as AxiosError;
  }
}

export const editEmployee = async(id: string, data: EditEmployee) => {
  try {
    const response = await api.patch(`/api/employees/${id}/edit`, data);

    if (response.status === 200) {
      return response.data;
    }
  } catch (error) {
    throw error as AxiosError;
  }
}