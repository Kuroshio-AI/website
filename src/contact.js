// Contact form on the redesigned site. Posts to /api/contact (api/contact.js),
// which sends through EmailJS on the server, so no keys are shipped to the browser.

const SUCCESS = "Thank you. We will contact you within 24 hours.";
const FAILURE = "Something went wrong. Please email us directly at info@kuroshioai.com";

const form = document.getElementById("form");
const note = document.getElementById("note");
const button = form?.querySelector('button[type="submit"]');

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(form));

  button.disabled = true;
  note.textContent = "Sending...";

  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(String(response.status));
    form.reset();
    note.textContent = SUCCESS;
  } catch {
    note.textContent = FAILURE;
  } finally {
    button.disabled = false;
  }
});
