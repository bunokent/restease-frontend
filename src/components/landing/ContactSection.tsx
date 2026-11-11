import React, { useState } from "react"
import { motion } from "framer-motion"
import { Phone, Mail, MapPin, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { sendContactMessage } from "@/services/contact.service"
import type { AxiosError } from "axios"
import { toast } from "sonner"

interface ContactSectionProps {
  company: {
    f_name?: string | null
    l_name?: string | null
    phone_number?: string | null
    email?: string | null
    address?: string | null
    office_hours?: string | null
    emergency_support_number?: string | null
  } | null
}

interface ContactFormData {
  name: string
  email: string
  phone: string
  message: string
}

export const ContactSection = ({ company }: ContactSectionProps) => {
  const [contactForm, setContactForm] = useState<ContactFormData>({
    name: "",
    email: "",
    phone: "",
    message: "",
  })
  const [contactSubmitting, setContactSubmitting] = useState(false)

  const contactInfo = company
    ? [
        {
          icon: Phone,
          title: "Phone",
          detail: company.phone_number ?? "(032) 420-8689",
          sub: company.office_hours ?? "Available 24/7",
        },
        {
          icon: Mail,
          title: "Email",
          detail: company.email ?? "info@stwilliamfunerals.com",
          sub: "We respond within 24 hours",
        },
        {
          icon: MapPin,
          title: "Location",
          detail: company.address ?? "Osmena avenue",
          sub: "Poblacion Dalaguete, Cebu",
        },
        {
          icon: Clock,
          title: "Office Hours",
          detail: company.office_hours ?? "Mon-Fri: 9:00 AM - 5:00 PM",
          sub: "Emergency services 24/7",
        },
      ]
    : [
        {
          icon: Phone,
          title: "Phone",
          detail: "(032) 420-8689",
          sub: "Available 24/7",
        },
        {
          icon: Mail,
          title: "Email",
          detail: "info@stwilliamfunerals.com",
          sub: "We respond within 24 hours",
        },
        {
          icon: MapPin,
          title: "Location",
          detail: "Osmena avenue",
          sub: "Poblacion Dalaguete, Cebu",
        },
        {
          icon: Clock,
          title: "Office Hours",
          detail: "Mon-Fri: 9:00 AM - 5:00 PM",
          sub: "Emergency services 24/7",
        },
      ] as const

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setContactSubmitting(true)

    try {
      await sendContactMessage(contactForm)
      toast.success("Message sent! We'll get back to you soon.")
      setContactForm({ name: "", email: "", phone: "", message: "" })
    } catch (error) {
      const axiosError = error as AxiosError<{
        message?: string
        errors?: Record<string, string[]>
      }>
      const backendErrors = axiosError.response?.data?.errors
      if (backendErrors) {
        const firstError = Object.values(backendErrors)[0]?.[0]
        toast.error(firstError ?? "Validation failed. Please check your fields.")
      } else {
        toast.error(
          axiosError.response?.data?.message ??
            "Failed to send message. Please try again later."
        )
      }
    } finally {
      setContactSubmitting(false)
    }
  }

  return (
    <section
      id="contact"
      className="scroll-mt-20 bg-background py-16 sm:py-20"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-12 text-center sm:mb-16"
        >
          <Badge variant="secondary" className="mb-4">
            Contact Us
          </Badge>
          <h2 className="mb-4 text-3xl font-bold text-foreground sm:text-4xl md:text-5xl">
            We're Here to Help
          </h2>
          <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
            Contact us 24/7 for immediate assistance or to arrange a
            consultation.
          </p>
        </motion.div>

        <div className="flex flex-col gap-8 md:gap-12 lg:flex-row">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:w-1/2"
          >
            <div className="space-y-4 sm:space-y-6">
              {contactInfo.map((item, index) => (
                <div key={index} className="flex items-start space-x-4">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:h-12 sm:w-12">
                    <item.icon className="h-5 w-5 text-primary sm:h-6 sm:w-6" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="text-sm text-muted-foreground sm:text-base">
                      {item.detail}
                    </p>
                    <p className="text-xs text-muted-foreground sm:text-sm">
                      {item.sub}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="lg:w-1/2"
          >
            <Card>
              <CardHeader>
                <CardTitle>Send Us a Message</CardTitle>
                <CardDescription>
                  We'll get back to you as soon as possible
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form className="space-y-4" onSubmit={handleSubmit}>
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      placeholder="Your full name"
                      value={contactForm.name}
                      onChange={(e) =>
                        setContactForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      disabled={contactSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      value={contactForm.email}
                      onChange={(e) =>
                        setContactForm((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }))
                      }
                      disabled={contactSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="(032) 420-8689"
                      value={contactForm.phone}
                      onChange={(e) =>
                        setContactForm((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                      disabled={contactSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      rows={4}
                      placeholder="Tell us how we can help..."
                      value={contactForm.message}
                      onChange={(e) =>
                        setContactForm((prev) => ({
                          ...prev,
                          message: e.target.value,
                        }))
                      }
                      disabled={contactSubmitting}
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={contactSubmitting}
                  >
                    {contactSubmitting ? "Sending…" : "Send Message"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
