// Sends WhatsApp messages through the bestsms WhatsApp panel API.
// Settings come from .env: WHATSAPP_ENABLED, WHATSAPP_API_URL, WHATSAPP_API_KEY.
const axios = require("axios");

const TRAINING_LOCATION = "RTO Office, Peth Road, Nashik";
const CONTACT_LINE = "For any query, call 9595538666 or email secretary@nashikfirst.com.";

// Accepts 10-digit Indian numbers (with or without +91 / spaces) and returns "91XXXXXXXXXX".
const toIndianMobile = (value) => {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return null;
};

// Never throws: a WhatsApp problem must not break a booking.
const sendWhatsApp = async (mobile, message) => {
  if (process.env.WHATSAPP_ENABLED !== "true") {
    console.log("WhatsApp sending is disabled; skipped.");
    return { ok: false, skipped: true };
  }
  const { WHATSAPP_API_URL, WHATSAPP_API_KEY } = process.env;
  if (!WHATSAPP_API_URL || !WHATSAPP_API_KEY) {
    console.error("WhatsApp not sent: WHATSAPP_API_URL or WHATSAPP_API_KEY is missing in .env");
    return { ok: false, skipped: true };
  }
  const number = toIndianMobile(mobile);
  if (!number) {
    console.error(`WhatsApp not sent: invalid mobile number "${mobile}"`);
    return { ok: false, skipped: true };
  }

  // Build the URL by hand so spaces become %20 (not "+").
  const url = `${WHATSAPP_API_URL}?apikey=${encodeURIComponent(WHATSAPP_API_KEY)}` +
    `&mobile=${number}&msg=${encodeURIComponent(message)}`;
  try {
    const response = await axios.get(url, { timeout: 15000 });
    const body = typeof response.data === "string" ? response.data : JSON.stringify(response.data);
    console.log(`WhatsApp sent to ${number}: ${String(body).slice(0, 200)}`);
    return { ok: true, data: response.data };
  } catch (error) {
    console.error(`WhatsApp failed for ${number}: ${error.message}`);
    return { ok: false, error: error.message };
  }
};

// Booking confirmation text. `group` bookings ask all participants to arrive 10 minutes early.
const bookingConfirmationMessage = ({ name, category, when, group }) =>
  `Hi ${name}, your booking for ${category} (Road Safety & Traffic Awareness Training) is confirmed on ${String(when || "").replace(/\.+$/, "")}. ` +
  (group
    ? `Please ensure all participants reach ${TRAINING_LOCATION} 10 minutes before. `
    : `Please be present 30 minutes before at ${TRAINING_LOCATION}. `) +
  `${CONTACT_LINE} - Nashik First`;

// Staff numbers for the "bus booked" alert, from WHATSAPP_BUS_ALERT_NUMBERS (comma separated).
const busAlertNumbers = () =>
  String(process.env.WHATSAPP_BUS_ALERT_NUMBERS || "")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean);

module.exports = {
  sendWhatsApp,
  toIndianMobile,
  bookingConfirmationMessage,
  busAlertNumbers,
  TRAINING_LOCATION,
};
