import type React from "react"
import Link from "next/link"

interface SocialLinkProps {
  href: string
  label: string
  className?: string
  children: React.ReactNode
}

export function SocialLink({ href, label, className = "", children }: SocialLinkProps) {
  return (
    <Link
      href={href}
      className={`group flex items-center gap-3 transition-colors duration-300 ${className}`}
      aria-label={label}
    >
      {children}
    </Link>
  )
}
