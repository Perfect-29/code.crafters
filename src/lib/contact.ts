import { contactConfig } from "@/config/contact";

export {
  contactConfig,
  INSTAGRAM_MESSAGE,
  TELEGRAM_MESSAGE,
  WHATSAPP_MESSAGE,
  type ContactConfig,
} from "@/config/contact";

export function getContactConfig() {
  return contactConfig;
}
