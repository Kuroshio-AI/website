// Vercel serverless function: sends the contact form through EmailJS on the server,
// so no EmailJS keys ever reach the browser.
//
// Needs these environment variables in Vercel (server-side only, no VITE_ prefix):
//   EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY
// and in the EmailJS dashboard: Account > Security > "Allow EmailJS API for
// non-browser applications" switched on. The private key is on the same page.

const RECIPIENTS = "info@kuroshioai.com, noufal@kuroshioai.com";
const LIMITS = { name: 120, company: 160, email: 200, phone: 40, interest: 80, message: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false });
  }

  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY } = process.env;
  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY || !EMAILJS_PRIVATE_KEY) {
    const missing = ["EMAILJS_SERVICE_ID", "EMAILJS_TEMPLATE_ID", "EMAILJS_PUBLIC_KEY", "EMAILJS_PRIVATE_KEY"].filter((k) => !process.env[k]);
    console.error("contact: EmailJS environment variables are missing", missing);
    return res.status(500).json({ ok: false, reason: `missing ${missing.join(", ")}` });
  }

  const body = typeof req.body === "string" ? safeParse(req.body) : req.body ?? {};

  // Honeypot: real visitors never see or fill this field.
  if (clean(body.kx_hp, 200)) {
    console.warn("contact: honeypot filled, dropped");
    // TEMP diagnostic flag: remove once the form works on the preview.
    return res.status(200).json({ ok: true, filtered: true });
  }

  const f = Object.fromEntries(Object.entries(LIMITS).map(([k, max]) => [k, clean(body[k], max)]));
  if (!f.name || !f.company || !EMAIL_RE.test(f.email)) {
    return res.status(400).json({ ok: false, reason: "invalid fields" });
  }

  const message = f.interest ? `Interested in: ${f.interest}\n\n${f.message}` : f.message;

  const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      accessToken: EMAILJS_PRIVATE_KEY,
      template_params: {
        company: f.company,
        company_name: f.company,
        country: "",
        designation_role: "",
        email: f.email,
        from_name: f.name,
        industry: f.interest,
        interest: f.interest,
        message,
        name: f.name,
        phone: f.phone,
        phone_number: f.phone,
        reply_to: f.email,
        role: "",
        time: new Date().toLocaleString("en-GB", { timeZone: "Asia/Dubai" }),
        title: "Website contact form",
        to_email: RECIPIENTS,
        to_emails: RECIPIENTS,
      },
    }),
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 200);
    console.error("contact: EmailJS returned", response.status, detail);
    // TEMP diagnostic: remove once the form works on the preview.
    return res.status(502).json({ ok: false, reason: `EmailJS ${response.status}: ${detail}` });
  }
  return res.status(200).json({ ok: true });
}

function safeParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}
