import { fetchEmployee, fetchEmployees, fetchRolePermissions } from "@/services/hris.service.ts"
import type { AxiosError } from "axios"
import type { LoaderFunctionArgs } from "react-router-dom"

export const employeesLoader = async () => {
  try {
    const response = await fetchEmployees()

    return response.data
  } catch (error) {
    const axiosError = error as AxiosError

    console.error(axiosError);
  }
}

export const employeeLoader =  async ({params}: LoaderFunctionArgs) => {
  const id = params.id;

  if (!id) {
    throw new Response("Employee ID is required", {status: 400});
  }

  try {
    const response = await fetchEmployee(id);

    return response.data;
  } catch (error) {
    const axiosError = error as AxiosError;

    console.error(axiosError);
  } }

export const  rolePermissionsLoader = async () => {
  try {
    const response = await fetchRolePermissions();

    return response.data
  } catch(errors) {
    const axiosError = errors as AxiosError;
    console.error(axiosError)
  }
}
