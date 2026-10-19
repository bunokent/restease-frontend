import type { AxiosError } from "axios"

/**
 * Pull the most specific message out of an API error.
 *
 * Prefers Laravel's first field-level validation message, then the generic
 * API `message`, then the JS error message, and finally `fallback`.
 */
export const extractApiError = (error: unknown, fallback: string): string => {
    const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
    }>

    const errors = axiosError?.response?.data?.errors

    if (errors) {
        const first = Object.values(errors)[0]
        if (first?.[0]) return first[0]
    }

    return (
        axiosError?.response?.data?.message ??
        (error instanceof Error ? error.message : undefined) ??
        fallback
    )
}
