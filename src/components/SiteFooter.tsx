import { Link } from "@tanstack/react-router";
import { Instagram, MapPin, MessageCircle, Phone, Mail, Clock } from "lucide-react";

import logo from "@/assets/logo-friends-car.png";
import { categories } from "@/data/vehicles";
import { TERMS_PDF_URL } from "@/lib/links";
import { INSTAGRAM_URL, MAPS_URL, WHATSAPP_URL, WHATSAPP_DISPLAY } from "@/lib/links";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 px-5 py-10 sm:px-10 sm:py-12">
      <div className="grid gap-9 md:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
        <div>
          <div className="flex items-center gap-2">
            <img src={logo} alt="Friends Car logo" width={512} height={512} className="h-9 w-9 object-contain" />
            <span className="text-lg font-extrabold tracking-tight">Friends Car</span>
          </div>
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-foreground">
            Friends Car Services (India) Private Limited
            <br />
            Office: Plot No.9, Golf Link Colony, Lalghati Square, Bhopal (M.P.) 462030
          </p>
          <p className="mt-3 text-[0.68rem] leading-relaxed text-foreground">
            Self-drive car rentals across Bhopal, Indore, Ujjain and Madhya Pradesh — hatchbacks,
            sedans and SUVs on daily, weekly and monthly plans, with doorstep delivery available on
            request.
          </p>
        </div>

        <div>
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-foreground">
            Browse cars
          </p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link to="/" className="text-xs font-medium text-foreground/75 hover:text-foreground">
                Home
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.key}>
                <Link
                  to="/category/$key"
                  params={{ key: c.key }}
                  className="text-xs font-medium text-foreground/75 hover:text-foreground"
                >
                  {c.label} cars
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-foreground">
            Good to know
          </p>
          <ul className="mt-3 space-y-2 text-xs text-foreground">
            <li>Valid driving licence &amp; government ID required</li>
            <li>Unlimited-kilometre and limited-kilometre plans</li>
            <li>Refundable security deposit at pickup</li>
            <li>Fuel/CNG on actuals, vehicle returned as received</li>
            <li>Roadside assistance on all bookings</li>
            <li>
              <a href={TERMS_PDF_URL} target="_blank" rel="noreferrer" className="link-blue">
                Privacy Policy &amp; Terms of Use
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-foreground">
            Get in touch
          </p>
          <ul className="mt-3 space-y-2 text-xs text-foreground">
            <li className="flex items-center gap-2">
              <Phone size={14} strokeWidth={1.75} /> +91 {WHATSAPP_DISPLAY}
            </li>
            <li className="flex items-center gap-2">
              <Mail size={14} strokeWidth={1.75} /> friendscarindia@gmail.com
            </li>
            <li className="flex items-center gap-2">
              <Clock size={14} strokeWidth={1.75} /> Open all days · 7:00 AM – 11:00 PM
            </li>
            <li className="flex items-start gap-2">
              <MapPin size={14} strokeWidth={1.75} className="mt-0.5 shrink-0" />
              Lalghati Square, Bhopal (M.P.) 462030
            </li>
          </ul>

          <div className="mt-4 flex items-center gap-3">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Friends Car on Instagram"
              className="rounded-full border border-border p-2 text-foreground transition-colors hover:text-foreground"
            >
              <Instagram size={15} strokeWidth={1.75} />
            </a>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Chat with Friends Car on WhatsApp"
              className="rounded-full border border-border p-2 text-foreground transition-colors hover:text-foreground"
            >
              <MessageCircle size={15} strokeWidth={1.75} />
            </a>
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Friends Car location on Google Maps"
              className="rounded-full border border-border p-2 text-foreground transition-colors hover:text-foreground"
            >
              <MapPin size={15} strokeWidth={1.75} />
            </a>
          </div>
        </div>
      </div>

      <div className="mt-9 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-5 text-[0.65rem] text-foreground">
        <p>© {new Date().getFullYear()} Friends Car Services (India) Private Limited. All rights reserved.</p>
        <a href={TERMS_PDF_URL} target="_blank" rel="noreferrer" className="link-blue">
          Terms &amp; Conditions (PDF)
        </a>
      </div>

      <div className="mt-5 flex justify-center">
        <a
          href="https://opencupboard.in"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background shadow-sm transition-transform hover:scale-[1.03] active:scale-[0.98]"
        >
          Made with <span aria-hidden="true">💛</span> by
          <span className="underline underline-offset-2">Open Cupboard</span>
          <span aria-hidden="true" className="text-[0.8em]">
            ↗
          </span>
        </a>
      </div>
    </footer>
  );
}
