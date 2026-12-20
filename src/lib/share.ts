// WhatsApp sharing: a wa.me link opens WhatsApp (app or web) with the text ready; nothing is sent by us.
export const whatsappShareUrl = (text: string, url: string) =>
  `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`
