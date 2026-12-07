"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Instagram } from "lucide-react";
import Logo from "./Logo";
import { INSTAGRAM_URL, isDashboardRoute } from "@/lib/site";

export default function Footer() {
  const pathname = usePathname();
  const isDashboard = isDashboardRoute(pathname);
  if (isDashboard) return null;

  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-forest-slate text-warm-sand pt-20 pb-8 border-t border-muted-sage/20 relative z-10">
      <div className="max-w-7xl mx-auto px-6 md:px-12 grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8 mb-16">
        {/* Column 1: Brand & Tagline */}
        <div className="flex flex-col space-y-4">
          <Link
            href="/"
            className="flex items-center"
            aria-label="The Brain Tea — Home"
          >
            <Logo variant="light" className="w-24 h-24 shrink-0" />
          </Link>
          <p className="font-dmsans text-sm text-warm-sand/80 leading-relaxed max-w-sm">
            A compassionate, safe, and professional mental health practice
            dedicated to supporting individuals, couples, and families through
            evidence-based psychotherapy.
          </p>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="The Brain Tea on Instagram"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-warm-sand/30 text-warm-sand/80 hover:text-warm-sand hover:border-warm-sand/60 transition-colors"
          >
            <Instagram size={16} />
          </a>
        </div>

        {/* Column 2: Quick Links */}
        <div className="flex flex-col space-y-4 md:border-l md:border-muted-sage/20 md:pl-12">
          <h2 className="font-cormorant text-xl font-semibold tracking-wide text-warm-sand">
            Quick Links
          </h2>
          <nav className="flex flex-col space-y-2.5">
            <Link
              href="/"
              className="font-dmsans text-sm text-warm-sand/80 hover:text-warm-sand transition-colors"
            >
              Home
            </Link>
            <Link
              href="/about"
              className="font-dmsans text-sm text-warm-sand/80 hover:text-warm-sand transition-colors"
            >
              About the Practice
            </Link>
            <Link
              href="/services"
              className="font-dmsans text-sm text-warm-sand/80 hover:text-warm-sand transition-colors"
            >
              Our Services
            </Link>
            <Link
              href="/internship"
              className="font-dmsans text-sm text-warm-sand/80 hover:text-warm-sand transition-colors"
            >
              Internship Program
            </Link>
            <Link
              href="/faq"
              className="font-dmsans text-sm text-warm-sand/80 hover:text-warm-sand transition-colors"
            >
              Frequently Asked Questions
            </Link>
            <Link
              href="/book"
              className="font-dmsans text-sm text-warm-sand/80 hover:text-warm-sand transition-colors"
            >
              Book Appointment
            </Link>
            <Link
              href="/admin/login"
              className="font-dmsans text-sm text-warm-sand/80 hover:text-warm-sand transition-colors"
            >
              Admin Portal
            </Link>
          </nav>
        </div>

        {/* Column 3: Contact Info */}
        <div className="flex flex-col space-y-4 md:border-l md:border-muted-sage/20 md:pl-12">
          <h2 className="font-cormorant text-xl font-semibold tracking-wide text-warm-sand">
            Contact Info
          </h2>
          <div className="font-dmsans text-sm text-warm-sand/80 space-y-3 leading-relaxed">
            <p>
              <span className="block font-medium text-warm-sand">Address:</span>
              Flat No. 8, 5th Floor, Abhimanshree Apartments 2,
              <br />
              above ICICI Direct, Sakal Nagar, Aundh, Pune 411008
              <br />
              <span className="text-warm-sand/60 text-xs">
                Near Sakal Nagar Metro station
              </span>
            </p>
            <p>
              <span className="block font-medium text-warm-sand">
                Phone / WhatsApp:
              </span>
              +91 93098 33817
            </p>
            <p>
              <span className="block font-medium text-warm-sand">Email:</span>
              admin@thebraintea.co.in
            </p>
            <p>
              <span className="block font-medium text-warm-sand">Hours:</span>
              Monday – Saturday: 9:00 AM – 8:00 PM
              <br />
              Sunday: 10:00 AM – 4:00 PM
            </p>
          </div>
        </div>
      </div>

      {/* Legal / Policy Links */}
      <div className="max-w-7xl mx-auto px-6 md:px-12 border-t border-muted-sage/20 pt-8 pb-6">
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-dmsans">
          <button type="button" className="text-warm-sand/70 hover:text-warm-sand text-xs" onClick={() => { try { localStorage.removeItem("tbt-analytics-consent"); for (const key of ["utmSource", "utmCampaign", "gclid", "fbclid"]) sessionStorage.removeItem(`tbt:${key}`); } catch {} window.location.reload(); }}>Cookie preferences</button>
          {[
            { name: "Terms & Conditions", href: "/terms" },
            { name: "Privacy Policy", href: "/privacy" },
            { name: "Refund & Cancellation Policy", href: "/refund-policy" },
            { name: "Contact Us", href: "/contact" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-warm-sand/70 hover:text-warm-sand transition-colors"
            >
              {link.name}
            </Link>
          ))}
        </nav>
      </div>

      {/* Bottom Bar */}
      <div className="max-w-7xl mx-auto px-6 md:px-12 border-t border-muted-sage/20 pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-warm-sand/50 font-dmsans">
        <p>
          © {currentYear} The Brain Tea Mental Health Clinic. All rights
          reserved.
        </p>
        <p className="mt-2 md:mt-0">
          Confidentiality guaranteed. Professional Mental Health Services.
        </p>
      </div>
    </footer>
  );
}
