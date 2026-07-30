/**
 * Email Sending Utility
 * Uses Nodemailer to send transactional emails (e.g. password resets).
 * Falls back to console.log in development when SMTP_USER is not configured.
 */
const nodemailer = require('nodemailer');

/**
 * Send an email using the configured SMTP transport.
 * In development mode with no SMTP_USER, logs the email to console instead.
 *
 * @param {Object} options
 * @param {string} options.to - Recipient email address
 * @param {string} options.subject - Email subject line
 * @param {string} options.html - Email body as HTML
 */
const sendEmail = async ({ to, subject, html }) => {
  // In development, if SMTP_USER is empty, just log the email
  if (process.env.NODE_ENV === 'development' && !process.env.SMTP_USER) {
    console.log('========== EMAIL (Dev Mode - Not Sent) ==========');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${html}`);
    console.log('==================================================');
    return;
  }

  // Create the SMTP transporter with environment variables
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10),
    secure: parseInt(process.env.SMTP_PORT, 10) === 465, // true for port 465, false for others
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  // Define the email message
  const mailOptions = {
    from: `"Smart Cloud POS" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
  };

  // Send the email
  await transporter.sendMail(mailOptions);
  console.log(`Email sent successfully to ${to}`);
};

module.exports = sendEmail;
