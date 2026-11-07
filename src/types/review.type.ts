export interface ReviewClient {
  id: string
  full_name: string
}

export interface Review {
  id: string
  client_id: string
  rating: number
  comment: string | null
  created_at: string
  updated_at: string
  client: ReviewClient
}

/** Envelope returned by the public reviews index endpoint. */
export interface ReviewListResponse {
  data: {
    reviews: Review[]
  }
  message: string
}

/** Envelope returned by single-review endpoints. */
export interface ReviewResponse {
  data: {
    review: Review
  }
  message: string
}
