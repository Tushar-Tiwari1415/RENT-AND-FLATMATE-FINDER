const nodemailer = require("nodemailer");

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("Email credentials not configured. Emails will be logged to console instead.");
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  return transporter;
};

const sendEmail = async ({ to, subject, html }) => {
  try {
    const t = getTransporter();
    if (!t) {
      console.log(`[EMAIL - not sent, no SMTP configured] To: ${to} | Subject: ${subject}`);
      return { sent: false, reason: "no_smtp_configured" };
    }

    await t.sendMail({
      from: process.env.EMAIL_FROM || "Rent & Flatmate Finder <no-reply@rentfinder.com>",
      to,
      subject,
      html,
    });

    return { sent: true };
  } catch (err) {
    console.error(`Failed to send email to ${to}: ${err.message}`);
    return { sent: false, reason: err.message };
  }
};

const emailTemplates = {
  highCompatibilityInterest: ({ ownerName, tenantName, listingTitle, score, explanation }) => ({
    subject: `High-match tenant interested in "${listingTitle}"`,
    html: `
      <p>Hi ${ownerName},</p>
      <p><strong>${tenantName}</strong> has expressed interest in your listing "<strong>${listingTitle}</strong>"
      with a compatibility score of <strong>${score}/100</strong>.</p>
      <p><em>${explanation}</em></p>
      <p>Log in to your dashboard to accept or decline this request.</p>
    `,
  }),
  interestDecision: ({ tenantName, listingTitle, status }) => ({
    subject: `Your interest in "${listingTitle}" was ${status}`,
    html: `
      <p>Hi ${tenantName},</p>
      <p>Your interest in the listing "<strong>${listingTitle}</strong>" has been
      <strong>${status}</strong> by the owner.</p>
      ${
        status === "accepted"
          ? "<p>You can now chat with the owner in real time from your dashboard.</p>"
          : "<p>Don't worry, keep browsing — there are more listings that may match your preferences.</p>"
      }
    `,
  }),
};

module.exports = { sendEmail, emailTemplates };
