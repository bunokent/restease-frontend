import { motion } from "framer-motion"
import { Award, Users, Star, Shield } from "lucide-react"

interface StatItem {
  number: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const STATS: StatItem[] = [
  { number: "45+", label: "Years of Service", icon: Award },
  { number: "10K+", label: "Families Served", icon: Users },
  { number: "4.9", label: "Average Rating", icon: Star },
  { number: "24/7", label: "Support Available", icon: Shield },
]

export const StatsSection = () => {
  return (
    <section className="relative z-10 border-y bg-background/95 py-16 sm:py-20 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {STATS.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="text-center"
            >
              <stat.icon className="mx-auto mb-2 h-8 w-8 text-primary" />
              <div className="text-2xl font-bold text-foreground sm:text-3xl md:text-4xl">
                {stat.number}
              </div>
              <div className="text-sm text-muted-foreground sm:text-base">
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
