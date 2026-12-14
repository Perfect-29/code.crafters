"use client";

import { MessageCircle, Phone, Send } from "lucide-react";
import {
  INSTAGRAM_MESSAGE,
  TELEGRAM_MESSAGE,
  type ContactConfig,
} from "@/config/contact";
import { useState } from "react";

type ContactIconsProps = {
  contact: ContactConfig;
};

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1.15" fill="currentColor" />
    </svg>
  );
}

export default function ContactIcons({ contact }: ContactIconsProps) {
  const [copied, setCopied] = useState("");
  const whatsappHref = contact.whatsappUrl;
  const instagramHref = contact.instagramUrl;
  const phoneHref = contact.phoneUrl;
  const telegramHref = contact.telegramAppUrl;

  async function copyMessage(platform: string, message: string) {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(platform);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("");
    }
  }

  function openTelegram() {
    window.location.href = contact.telegramAppUrl;
    window.setTimeout(() => {
      window.open(contact.telegramUrl, "_blank", "noopener,noreferrer");
    }, 900);
  }

  const links = [
    {
      label: "WhatsApp",
      href: whatsappHref,
      className: "contact-icon-whatsapp",
      icon: <MessageCircle size={19} />,
      tooltip: "WhatsApp",
    },
    {
      label: "Instagram",
      href: instagramHref,
      className: "contact-icon-instagram",
      icon: <InstagramIcon />,
      tooltip: `Instagram — Suggested: ${INSTAGRAM_MESSAGE}`,
    },
    {
      label: "Phone",
      href: phoneHref,
      className: "contact-icon-phone",
      icon: <Phone size={18} />,
      tooltip: "Phone",
    },
    {
      label: "Telegram",
      href: telegramHref,
      className: "contact-icon-telegram",
      icon: <Send size={18} />,
      tooltip: "Telegram",
    },
  ];

  return (
    <div className="connect-icons" aria-label="Let's Connect">
      <div className="connect-heading">
        <span className="connect-label">LET&apos;S CONNECT</span>
        <p>Have an idea? Let&apos;s turn it into something extraordinary.</p>
      </div>
      <div className="connect-icon-row">
        {links.map((link) => {
          const content = (
            <>
              <span className="contact-icon-glyph">{link.icon}</span>
              <span className="contact-icon-tooltip" role="tooltip">{link.tooltip}</span>
            </>
          );

          return link.href ? (
            <a
              key={link.label}
              className={`contact-icon ${link.className}`}
              href={link.href}
              target={link.label === "Phone" ? undefined : "_blank"}
              rel={link.label === "Phone" ? undefined : "noopener noreferrer"}
              aria-label={link.tooltip}
              onClick={link.label === "Telegram" ? (event) => {
                event.preventDefault();
                openTelegram();
              } : undefined}
            >
              {content}
            </a>
          ) : (
            <span
              key={link.label}
              className={`contact-icon contact-icon-unavailable ${link.className}`}
              aria-label={`${link.label} unavailable`}
              title={`${link.label} details not configured`}
            >
              {content}
            </span>
          );
        })}
      </div>
      <div className="connect-copy-actions" aria-label="Copy suggested messages">
        <button type="button" onClick={() => copyMessage("instagram", INSTAGRAM_MESSAGE)}>
          {copied === "instagram" ? "Instagram message copied" : "Copy Instagram message"}
        </button>
        <button type="button" onClick={() => copyMessage("telegram", TELEGRAM_MESSAGE)}>
          {copied === "telegram" ? "Telegram message copied" : "Copy Telegram message"}
        </button>
      </div>
    </div>
  );
}
