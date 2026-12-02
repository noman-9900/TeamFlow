
const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const sendRegistrationEmail = async (user) => {
  if (!process.env.RESEND_API_KEY) {
    console.error("RESEND_API_KEY is missing");
    return { success: false };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || "onboarding@resend.dev",
      to: user.email,
      subject: "Welcome to TeamFlow!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2>Welcome to TeamFlow, ${user.name}!</h2>
          <p>Your TeamFlow account has been successfully registered.</p>
          <p>You can now log in using your registered email and password.</p>
          <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/login"
             style="display: inline-block; padding: 12px 20px;
             background: #2563eb; color: white; text-decoration: none;
             border-radius: 5px;">
            Login to TeamFlow
          </a>
          <p>Thank you for joining TeamFlow!</p>
          <p>TeamFlow Team</p>
        </div>
      `,
    });

    if (error) {
      console.error("Registration email error:", error);
      return { success: false };
    }

    return { success: true, messageId: data?.id };
  } catch (error) {
    console.error("Email service error:", error);
    return { success: false };
  }
};

module.exports = { sendRegistrationEmail };
