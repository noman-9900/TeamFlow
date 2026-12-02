
const { Resend } = require("resend");
const ApiError = require("./ApiError");

async function sendEmail({ to, subject, text, actionUrl }) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new ApiError(503, "Email delivery is not configured");
    }

    console.warn("Email not sent: RESEND_API_KEY is missing");
    return { delivered: false };
  }

  try {
    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || "onboarding@resend.dev",
      to,
      subject,
      text,
      ...(actionUrl
        ? {
            html: `
              <div style="font-family: Arial, sans-serif;">
                <h2>${subject}</h2>
                <p>${text.replace(/\n/g, "<br>")}</p>
                <a href="${actionUrl}">Continue to TeamFlow</a>
              </div>
            `,
          }
        : {}),
    });

    if (error) {
      console.error("Resend email error:", error);
      throw new ApiError(502, "Email provider rejected the message");
    }

    return {
      delivered: true,
      messageId: data?.id,
    };
  } catch (error) {
    console.error("Email sending failed:", error);
    throw error;
  }
}

module.exports = sendEmail;
