const WHATSAPP_PHONE = "593983013923";

export function buildWhatsAppUrl(message: string, phone: string = WHATSAPP_PHONE) {
  const clean = (phone || WHATSAPP_PHONE).replace(/[^\d]/g, "");
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function openWhatsApp(message: string, phone?: string) {
  const url = buildWhatsAppUrl(message, phone);
  window.open(url, "_blank", "noopener,noreferrer");
}
