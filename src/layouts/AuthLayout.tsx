import { Outlet } from "react-router-dom"
import SideRays from "@/components/react_bits/SideRays"

const AuthLayout = () => {
  const year = new Date().getFullYear()

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-y-0 left-0 w-full lg:w-1/2">
        <div className="absolute inset-0 bg-[#030712]" />
        <div className="absolute inset-0 [background-image:linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:50px_50px] opacity-60" />
        <div className="absolute inset-0">
          <SideRays rayColor1="#1447e6" rayColor2="#8ec5ff" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#030712]" />
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-1/2 z-[5] hidden w-px bg-white/10 lg:block" />
      <div className="relative z-10 grid min-h-screen grid-cols-1 lg:grid-cols-2">
        <div className="relative hidden min-h-screen flex-col justify-between px-12 py-12 lg:flex">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-lg">
              <span className="text-lg font-bold">SW</span>
            </div>

            <span className="text-sm font-semibold tracking-[0.18em] text-white/70">
              ST. WILLIAM
            </span>
          </div>

          <div className="max-w-lg pb-16">
            <p className="mb-6 text-xs font-semibold tracking-[0.25em] text-blue-500 uppercase">
              Funeral Services Portal
            </p>

            <h1 className="max-w-md font-serif text-5xl leading-[1.08] font-medium tracking-tight text-white xl:text-6xl">
              Serving families
              <br />
              with care &amp;
              <br />
              compassion.
            </h1>

            <p className="mt-7 text-justify text-base leading-7 text-white/50">
              Secure access to the St. William funeral home management portal.
              Manage services, client records, arrangements, and daily
              operations in one centralized system.
            </p>
          </div>

          {/* Footer */}
          <div className="flex items-center gap-3 text-xs text-white/30">
            <span>{`© ${year} St. William Funeral Home`}</span>
            <span>•</span>
            <span>All rights reserved</span>
          </div>
        </div>

        <div className="relative flex min-h-screen items-center justify-center bg-background px-6 py-12 sm:px-10 lg:px-16">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

export default AuthLayout
