import { motion } from "framer-motion"
import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Target, Eye, RefreshCw, Cross } from "lucide-react"

interface AboutSectionProps {
  company: {
    company_name?: string | null
    mission?: string | null
    vision?: string | null
    place_of_death?: string | null
  } | null
}

export const AboutSection = ({ company }: AboutSectionProps) => {
  const [showMissionVision, setShowMissionVision] = useState(false)

  return (
    <>
      <section id="about" className="scroll-mt-20 bg-background py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-8 md:gap-12 lg:flex-row">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:w-1/2"
            >
              <div className="relative">
                <div className="overflow-hidden rounded-2xl shadow-2xl">
                  <img
                    src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQIFC_38d52HvTk0FiUd5KO05d_B3GJ_zZQXhqLcUbdYuQH_cK1Omk5crqE&s=10"
                    alt="St. William Funeral Homes"
                    className="h-[300px] w-full sm:h-[400px]"
                  />
                </div>
                <div className="absolute -right-4 -bottom-4 rounded-2xl bg-primary p-4 text-primary-foreground shadow-xl sm:-right-6 sm:-bottom-6 sm:p-6">
                  <div className="text-2xl font-bold sm:text-3xl">25+</div>
                  <div className="text-xs sm:text-sm">Years of Trust</div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:w-1/2"
            >
              <Badge variant="secondary" className="mb-4">
                About Us
              </Badge>
              <h2 className="mb-4 text-3xl font-bold text-foreground sm:mb-6 sm:text-4xl md:text-5xl">
                Compassionate Care for Generations
              </h2>
              <p className="mb-6 text-base leading-relaxed text-muted-foreground sm:text-lg">
                At St. William Funeral Homes, we understand the profound loss of
                a loved one. For over four decades, we've been privileged to
                serve families in their time of need, providing comfort,
                guidance, and personalized services that celebrate unique lives.
              </p>
              <div className="mb-6 space-y-3 sm:mb-8 sm:space-y-4">
                {[
                  "Dedicated team of experienced funeral directors and support staff",
                  "Comprehensive services tailored to cultural and religious traditions",
                  "State-of-the-art facilities designed for comfort and reflection",
                ].map((text, index) => (
                  <div key={index} className="flex items-start">
                    <div className="mt-1.5 mr-3 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
                    <p className="text-sm text-muted-foreground sm:text-base">
                      {text}
                    </p>
                  </div>
                ))}
              </div>
              <Button size="lg" onClick={() => setShowMissionVision(true)}>
                View Mission/Vision
              </Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Mission/Vision Dialog */}
      <Dialog open={showMissionVision} onOpenChange={setShowMissionVision}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl">
          {/* Branded header */}
          <div className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-primary/5 to-background px-6 py-8 sm:px-8">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary opacity-20 blur-3xl"
            />
            <DialogHeader className="relative space-y-3 text-left">
              <Badge
                variant="outline"
                className="w-fit border-primary/20 bg-background/60 text-primary backdrop-blur"
              >
                <Cross className="mr-1.5 h-3.5 w-3.5" />
                About St. William
              </Badge>
              <DialogTitle className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Mission &amp; Vision
              </DialogTitle>
              <DialogDescription className="max-w-md text-sm leading-relaxed text-muted-foreground">
                The principles that guide our commitment to compassionate
                service.
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Body */}
          <div className="max-h-[60vh] overflow-y-auto px-6 py-6 sm:px-8">
            {company ? (
              <div className="space-y-4">
                <section className="rounded-xl border bg-card p-5">
                  <div className="mb-3 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                      <Target className="h-4 w-4 text-primary" />
                    </div>
                    <h3 className="text-sm font-semibold tracking-wide text-foreground uppercase">
                      Our Mission
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {company.mission?.trim() ||
                      "Our mission statement is being prepared."}
                  </p>
                </section>

                <section className="rounded-xl border bg-card p-5">
                  <div className="mb-3 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                      <Eye className="h-4 w-4 text-primary" />
                    </div>
                    <h3 className="text-sm font-semibold tracking-wide text-foreground uppercase">
                      Our Vision
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {company.vision?.trim() ||
                      "Our vision statement is being prepared."}
                  </p>
                </section>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Loading company information…
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <DialogFooter className="border-t bg-muted/30 px-6 py-4 sm:px-8">
            <Button
              variant="outline"
              onClick={() => setShowMissionVision(false)}
              className="w-full sm:w-auto"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
