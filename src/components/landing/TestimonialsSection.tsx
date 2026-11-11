import { motion } from "framer-motion"
import { Star } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import type { Review } from "@/types/review.type"

export const TestimonialsSection = ({ reviews }: { reviews: Review[] }) => {
  const testimonials = reviews.slice(0, 3).map((review) => ({
    quote: review.comment ?? "",
    name: review.client?.full_name ?? "Anonymous",
    rating: review.rating,
  }))

  if (testimonials.length === 0) return null

  return (
    <section
      id="testimonials"
      className="scroll-mt-20 bg-muted/30 py-16 sm:py-20"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-12 text-center sm:mb-16"
        >
          <Badge variant="secondary" className="mb-4">
            Testimonials
          </Badge>
          <h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl md:text-5xl">
            Families Trust Us
          </h2>
          <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
            Hear from families who entrusted us with honoring their loved ones
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                <CardContent className="pt-6">
                  <div className="mb-4 flex justify-center">
                    <div className="flex space-x-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={cn(
                            "h-4 w-4 sm:h-5 sm:w-5",
                            i < testimonial.rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-400"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mb-4 text-center text-sm text-muted-foreground italic sm:mb-6 sm:text-base">
                    "{testimonial.quote}"
                  </p>
                  <Separator className="mb-4" />
                  <div className="text-center">
                    <p className="font-bold text-foreground">
                      {testimonial.name}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
