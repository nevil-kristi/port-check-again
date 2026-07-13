import { Router } from "express";
import { Resend } from "resend";

const router = Router();

router.post("/contact", async (req, res) => {
  const { name, senderEmail, message } = req.body as {
    name?: string;
    senderEmail?: string;
    message?: string;
  };

  if (!name || !senderEmail || !message) {
    res.status(400).json({ error: "name, senderEmail, and message are required." });
    return;
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    // If no API key is configured, still return success (contact form still works visually)
    req.log.warn("RESEND_API_KEY not set — email not sent");
    res.json({ success: true, message: "Message received (email delivery not configured)." });
    return;
  }

  try {
    const resend = new Resend(resendApiKey);
    await resend.emails.send({
      from: "Contact Form <onboarding@resend.dev>",
      to: "mdtaqui.jhar@gmail.com",
      subject: `${name} from Contact Form`,
      replyTo: senderEmail,
      text: `Sender email: ${senderEmail}\n\n${message}`,
    });

    res.json({ success: true, message: "Email sent successfully." });
  } catch (err) {
    req.log.error({ err }, "Failed to send email");
    res.status(500).json({ error: "Failed to send email. Please try again later." });
  }
});

export default router;
