// Contact form on the redesigned site. Sends through EmailJS with the same
// template variables the old React form used, so the EmailJS template keeps working.
// The VITE_EMAILJS_* vars are inlined at build time; if any is missing the form fails closed.
import { send } from "@emailjs/browser";

const RECIPIENTS = "info@kuroshioai.com, noufal@kuroshioai.com";
const SUCCESS = "Thank you. We will contact you within 24 hours.";
const FAILURE = "Something went wrong. Please email us directly at info@kuroshioai.com";

const form = document.getElementById("form");
const note = document.getElementById("note");
const button = form?.querySelector('button[type="submit"]');

form?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
  if (!serviceId || !templateId || !publicKey) {
    note.textContent = FAILURE;
    return;
  }

  const data = new FormData(form);
  const get = (key) => String(data.get(key) ?? "").trim();
  const name = get("name");
  const company = get("company");
  const email = get("email");
  const phone = get("phone");
  const interest = get("interest");
  const message = get("message");

  button.disabled = true;
  note.textContent = "Sending...";

  try {
    await send(
      serviceId,
      templateId,
      {
        company,
        company_name: company,
        country: "",
        designation_role: "",
        email,
        from_name: name,
        industry: interest,
        interest,
        message: interest ? `Interested in: ${interest}\n\n${message}` : message,
        name,
        phone,
        phone_number: phone,
        reply_to: email,
        role: "",
        time: new Date().toLocaleString(),
        title: "Website contact form",
        to_email: RECIPIENTS,
        to_emails: RECIPIENTS,
      },
      { publicKey },
    );
    form.reset();
    note.textContent = SUCCESS;
  } catch {
    note.textContent = FAILURE;
  } finally {
    button.disabled = false;
  }
});
