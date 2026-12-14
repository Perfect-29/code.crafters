export type ContactConfig = {
  whatsappNumber: string;
  whatsappUrl: string;
  instagramUsername: string;
  instagramUrl: string;
  phoneNumber: string;
  phoneUrl: string;
  telegramNumber: string;
  telegramUrl: string;
  telegramAppUrl: string;
};

export const WHATSAPP_MESSAGE =
  "Hi CODE.CRAFTERS! I'm interested in your services. Can you share more details?";

export const INSTAGRAM_MESSAGE =
  "Hi CODE.CRAFTERS! I visited your website and would like to discuss a project.";

export const TELEGRAM_MESSAGE =
  "Hello CODE.CRAFTERS! I would like to discuss a project. Please share your details.";

export const contactConfig: ContactConfig = {
  whatsappNumber: "919443721471",
  whatsappUrl:
    "https://wa.me/919443721471?text=Hi%20CODE.CRAFTERS%21%20I%27m%20interested%20in%20your%20services.%20Can%20you%20share%20more%20details%3F",
  instagramUsername: "_.code.crafter._",
  instagramUrl: "https://www.instagram.com/_.code.crafter._/",
  phoneNumber: "+91 9443721471",
  phoneUrl: "tel:+919443721471",
  telegramNumber: "+91 9443721417",
  telegramUrl: "https://telegram.me/+919443721417",
  telegramAppUrl: "tg://resolve?phone=919443721417",
};
