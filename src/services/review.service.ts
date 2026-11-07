import { api } from "@/lib/axios"
import type { ReviewListResponse, Review } from "@/types/review.type"
import { AxiosError } from "axios"

/**
 * Fetch all reviews (public endpoint — no auth required).
 * Used to power the landing-page testimonials section.
 */
export const getReviews = async (): Promise<Review[]> => {
  try {
    const response = await api.get<ReviewListResponse>("/api/reviews/public")

    if (response.status === 200) {
      return response.data?.data?.reviews ?? []
    }
  } catch (error) {
    throw error as AxiosError
  }

  return []
}
