import AgencyHome from "@/components/agency-home";
import { contactConfig } from "@/config/contact";

export default function Home() {
  const contact = contactConfig;
  const contactPhone = contact.phoneNumber;

  return (
    <AgencyHome
      contact={{
        email: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "",
        phone: contactPhone,
        phoneHref: contactPhone ? `tel:${contactPhone.replace(/[^\d+]/g, "")}` : "",
        whatsapp: contact.whatsappUrl,
        contactIcons: contact,
        socials: [
          { label: "Instagram", href: contact.instagramUrl },
          { label: "LinkedIn", href: process.env.NEXT_PUBLIC_LINKEDIN_URL ?? "" },
          { label: "Behance", href: process.env.NEXT_PUBLIC_BEHANCE_URL ?? "" },
        ].filter((social) => social.href),
      }}
    />
  );
}
