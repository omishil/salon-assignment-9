"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Clock, Mail, MapPin, Phone, Scissors } from "lucide-react";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Browse Services", href: "/services" },
  { label: "Sign In", href: "/signin" },
  { label: "Create Account", href: "/signup" },
];

type IconProps = { className?: string };

function InstagramIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function XIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const socialLinks = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/salonbook",
    icon: InstagramIcon,
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/salonbook",
    icon: FacebookIcon,
  },
  {
    label: "X",
    href: "https://x.com/salonbook",
    icon: XIcon,
  },
];

const openingHours = [
  { days: "Monday - Friday", hours: "9:00 AM - 8:00 PM" },
  { days: "Saturday", hours: "10:00 AM - 6:00 PM" },
  { days: "Sunday", hours: "Closed" },
];

function MobileDropdown({
  title,
  isOpen,
  onToggle,
  children,
}: {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-white/10 pb-4 sm:border-0 sm:pb-0">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between text-left sm:hidden"
        aria-expanded={isOpen}
      >
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-purple-200 sm:text-sm">
          {title}
        </h2>
        <ChevronDown
          className={`size-4 text-purple-200 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      <h2 className="hidden text-sm font-semibold uppercase tracking-[0.14em] text-purple-200 sm:block">
        {title}
      </h2>

      <div className={`${isOpen ? "mt-4 block" : "hidden"} sm:mt-4 sm:block`}>
        {children}
      </div>
    </div>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();
  const [openSection, setOpenSection] = useState<
    "links" | "contact" | "hours" | null
  >(null);

  function toggleSection(section: "links" | "contact" | "hours") {
    setOpenSection((current) => (current === section ? null : section));
  }

  return (
    <footer className="border-t border-white/10 bg-purple-950 text-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-6 sm:grid-cols-2 sm:gap-10 xl:grid-cols-4">
          <div className="sm:col-span-2 xl:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15">
                <Scissors className="size-[18px]" strokeWidth={2.2} />
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight text-white">
                Salon<span className="text-purple-300">Book</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-purple-100/70 sm:text-sm">
              SalonBook makes it easy to discover trusted salon services, explore
              stylists, and book your next appointment online in just a few
              clicks.
            </p>

            <div className="mt-6 flex items-center gap-3">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="grid size-9 place-items-center rounded-full border border-white/10 bg-white/5 text-purple-100 transition hover:bg-white/10 hover:text-white"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          <MobileDropdown
            title="Quick Links"
            isOpen={openSection === "links"}
            onToggle={() => toggleSection("links")}
          >
            <ul className="space-y-3">
              {navLinks.map((link) => (
                <li key={link.href + link.label}>
                  <Link
                    href={link.href}
                    className="text-xs text-purple-100/75 transition hover:text-white sm:text-sm"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </MobileDropdown>

          <MobileDropdown
            title="Contact"
            isOpen={openSection === "contact"}
            onToggle={() => toggleSection("contact")}
          >
            <ul className="space-y-4 text-xs text-purple-100/75 sm:text-sm">
              <li>
                <a
                  href="tel:+15551234567"
                  className="flex items-start gap-3 transition hover:text-white"
                >
                  <Phone className="mt-0.5 size-4 shrink-0 text-purple-300" />
                  <span>+1 (555) 123-4567</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:hello@salonbook.com"
                  className="flex items-start gap-3 transition hover:text-white"
                >
                  <Mail className="mt-0.5 size-4 shrink-0 text-purple-300" />
                  <span>hello@salonbook.com</span>
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-purple-300" />
                <span>
                  123 Beauty Lane, Suite 12
                  <br />
                  New York, NY 10001
                </span>
              </li>
            </ul>
          </MobileDropdown>

          <MobileDropdown
            title="Opening Hours"
            isOpen={openSection === "hours"}
            onToggle={() => toggleSection("hours")}
          >
            <ul className="space-y-3">
              {openingHours.map((item) => (
                <li
                  key={item.days}
                  className="flex items-start gap-3 text-xs text-purple-100/75 sm:text-sm"
                >
                  <Clock className="mt-0.5 size-4 shrink-0 text-purple-300" />
                  <div>
                    <p className="font-medium text-white">{item.days}</p>
                    <p>{item.hours}</p>
                  </div>
                </li>
              ))}
            </ul>
          </MobileDropdown>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-purple-100/55 sm:flex-row sm:items-center sm:justify-between sm:text-sm">
          <p>© {year} SalonBook. All rights reserved.</p>
          <p>Designed for easy, beautiful salon bookings.</p>
        </div>
      </div>
    </footer>
  );
}
