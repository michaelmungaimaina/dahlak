// mailer.js — Nodemailer service + email templates
const nodemailer = require('nodemailer');
require('dotenv').config();

// ─── TRANSPORTER ──────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST || 'smtp.gmail.com',
  port:   parseInt(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// ─── SHARED STYLES ─────────────────────────────────────────────────
const EMAIL_STYLES = `
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Jost:wght@300;400;500;600&display=swap');
    * { box-sizing:border-box; margin:0; padding:0; }
    body { font-family:'Jost',Arial,sans-serif; background:#F5F0E8; color:#1A1A1A; }
    .wrapper { max-width:620px; margin:0 auto; padding:32px 16px; }
    .card { background:#fff; border-radius:4px; overflow:hidden; box-shadow:0 4px 24px rgba(45,90,61,.10); }
    .header { background:#2D5A3D; padding:36px 40px; text-align:center; }
    .header-logo { font-family:'Playfair Display',serif; font-size:26px; color:#fff; font-weight:700; }
    .header-sub { font-size:11px; color:rgba(255,255,255,.5); letter-spacing:3px; text-transform:uppercase; margin-top:4px; }
    .gold-bar { height:4px; background:linear-gradient(90deg,#C9A84C,#E4C97E,#C9A84C); }
    .body { padding:40px; }
    .headline { font-family:'Playfair Display',serif; font-size:28px; color:#2D5A3D; line-height:1.2; margin-bottom:16px; }
    .sub { font-size:16px; color:#4A4A4A; line-height:1.75; margin-bottom:28px; font-weight:300; }
    .info-box { background:#F5F0E8; border-left:4px solid #C9A84C; border-radius:0 4px 4px 0; padding:20px 24px; margin-bottom:28px; }
    .info-row { display:flex; align-items:flex-start; gap:12px; margin-bottom:10px; }
    .info-row:last-child { margin-bottom:0; }
    .info-label { font-size:11px; font-weight:700; letter-spacing:1.5px; text-transform:uppercase; color:#7A7A7A; min-width:100px; padding-top:2px; }
    .info-val { font-size:14px; color:#1A1A1A; font-weight:500; }
    .btn { display:inline-block; padding:14px 32px; background:#2D5A3D; color:#fff; border-radius:3px; font-size:12px; font-weight:700; letter-spacing:2px; text-transform:uppercase; text-decoration:none; margin-right:12px; margin-bottom:12px; }
    .btn-gold { background:#C9A84C; color:#1e3f2b; }
    .btn-wa { background:#25D366; color:#fff; }
    .divider { height:1px; background:#F0EBE0; margin:28px 0; }
    .footer-note { font-size:12px; color:#7A7A7A; line-height:1.75; text-align:center; padding:24px 40px; background:#FAFAFA; border-top:1px solid #F0EBE0; }
    .footer-note a { color:#2D5A3D; text-decoration:none; }
    .step-row { display:flex; align-items:flex-start; gap:16px; margin-bottom:20px; }
    .step-num { width:36px; height:36px; background:#2D5A3D; border-radius:50%; display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700; font-size:14px; flex-shrink:0; }
    .step-text strong { display:block; font-size:14px; color:#1A1A1A; margin-bottom:4px; }
    .step-text span { font-size:13px; color:#7A7A7A; }
    .badge { display:inline-block; background:#F0FDF4; border:1px solid #BBF7D0; color:#16A34A; padding:4px 14px; border-radius:100px; font-size:11px; font-weight:700; letter-spacing:.5px; }
  </style>
`;

// ─── TEMPLATE: CLIENT THANK YOU ────────────────────────────────────
function clientThankYouTemplate(quote) {
  const waLink = `https://wa.me/${(process.env.CONTACT_WHATSAPP || '254700000000').replace(/\D/g,'')}`;
  const siteUrl = process.env.BASE_URL || 'https://dahlakfurniture.co.ke';

  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Thank You — Dahlak Furniture</title>${EMAIL_STYLES}</head>
<body>
<div class="wrapper">
  <div class="card">
    <div class="header">
      <div class="header-logo">Dahlak Furniture</div>
      <div class="header-sub">Est. 1991 · Nairobi, Kenya</div>
    </div>
    <div class="gold-bar"></div>

    <div class="body">
      <p class="badge">✓ Request Received</p>
      <br/><br/>
      <h1 class="headline">Thank You, ${quote.name.split(' ')[0]}!</h1>
      <p class="sub">Your project enquiry has been received. Our team will contact you within <strong>24 hours</strong> to discuss your furniture requirements and prepare a tailored proposal.</p>

      <div class="info-box">
        <div class="info-row">
          <span class="info-label">Project</span>
          <span class="info-val">${quote.project_type || '—'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Scale</span>
          <span class="info-val">${quote.project_size || '—'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Your Phone</span>
          <span class="info-val">${quote.phone}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Reference #</span>
          <span class="info-val">DF-${String(quote.id).padStart(5,'0')}</span>
        </div>
      </div>

      <h3 style="font-family:'Playfair Display',serif;font-size:19px;color:#1A1A1A;margin-bottom:20px">What Happens Next</h3>
      <div class="step-row">
        <div class="step-num">1</div>
        <div class="step-text">
          <strong>Our team reviews your requirements</strong>
          <span>We'll review your project details and assign a dedicated project consultant.</span>
        </div>
      </div>
      <div class="step-row">
        <div class="step-num">2</div>
        <div class="step-text">
          <strong>We call you within 24 hours</strong>
          <span>Expect a call to ${quote.phone} from our team to discuss your project.</span>
        </div>
      </div>
      <div class="step-row">
        <div class="step-num">3</div>
        <div class="step-text">
          <strong>Receive a custom furniture proposal</strong>
          <span>A full pricing and design proposal tailored to your project and budget.</span>
        </div>
      </div>

      <div class="divider"></div>

      <p style="font-size:14px;color:#4A4A4A;margin-bottom:20px">Need to reach us sooner? You can view our portfolio of completed projects or chat with us directly on WhatsApp.</p>

      <a href="${siteUrl}/#/portfolio" class="btn">View Projects</a>
      <a href="${waLink}" class="btn btn-wa">💬 WhatsApp Us</a>
    </div>

    <div class="footer-note">
      <p><strong>Dahlak Furniture</strong> · ${process.env.CONTACT_ADDRESS || 'Industrial Area, Nairobi, Kenya'}</p>
      <p style="margin-top:6px">📞 ${process.env.CONTACT_PHONE || '+254 700 000 000'} &nbsp;·&nbsp; ✉️ <a href="mailto:${process.env.ADMIN_EMAIL}">${process.env.CONTACT_EMAIL || 'info@dahlakfurniture.co.ke'}</a></p>
      <p style="margin-top:12px;font-size:11px;color:#aaa">You're receiving this because you submitted a quote request on <a href="${siteUrl}">dahlakfurniture.co.ke</a>. If this was a mistake, please ignore this email.</p>
    </div>
  </div>
</div>
</body>
</html>`;
}

// ─── TEMPLATE: ADMIN NOTIFICATION ──────────────────────────────────
function adminNotificationTemplate(quote) {
  const adminUrl = process.env.BASE_URL || 'https://dahlakfurniture.co.ke';

  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>New Quote Request — Dahlak Admin</title>${EMAIL_STYLES}</head>
<body>
<div class="wrapper">
  <div class="card">
    <div class="header" style="background:#1e3f2b">
      <div class="header-logo">New Quote Request</div>
      <div class="header-sub">Dahlak Furniture Admin · Reference DF-${String(quote.id).padStart(5,'0')}</div>
    </div>
    <div class="gold-bar"></div>

    <div class="body">
      <p class="badge" style="background:#EFF6FF;border-color:#BFDBFE;color:#1D4ED8">🔔 Action Required</p>
      <br/><br/>
      <h1 class="headline" style="font-size:22px">A new project enquiry has been submitted</h1>
      <p class="sub" style="font-size:14px">Please review and follow up within 24 hours.</p>

      <div class="info-box">
        <div class="info-row">
          <span class="info-label">Name</span>
          <span class="info-val"><strong>${quote.name}</strong></span>
        </div>
        ${quote.company ? `<div class="info-row"><span class="info-label">Company</span><span class="info-val">${quote.company}</span></div>` : ''}
        <div class="info-row">
          <span class="info-label">Phone</span>
          <span class="info-val"><a href="tel:${quote.phone}" style="color:#2D5A3D">${quote.phone}</a></span>
        </div>
        <div class="info-row">
          <span class="info-label">Email</span>
          <span class="info-val"><a href="mailto:${quote.email}" style="color:#2D5A3D">${quote.email}</a></span>
        </div>
        <div class="info-row">
          <span class="info-label">Project Type</span>
          <span class="info-val">${quote.project_type || '—'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Project Size</span>
          <span class="info-val">${quote.project_size || '—'}</span>
        </div>
        ${quote.notes ? `<div class="info-row"><span class="info-label">Notes</span><span class="info-val">${quote.notes}</span></div>` : ''}
        ${quote.utm_source ? `<div class="info-row"><span class="info-label">UTM Source</span><span class="info-val">${quote.utm_source} / ${quote.utm_medium || ''} / ${quote.utm_campaign || ''}</span></div>` : ''}
        <div class="info-row">
          <span class="info-label">Submitted</span>
          <span class="info-val">${new Date().toLocaleString('en-KE', { timeZone:'Africa/Nairobi' })}</span>
        </div>
      </div>

      <a href="${adminUrl}/#admin/quotes" class="btn">Open Admin Dashboard</a>
      <a href="tel:${quote.phone}" class="btn btn-gold">📞 Call Now</a>
    </div>

    <div class="footer-note">
      <p>This is an automated notification from the Dahlak Furniture website.</p>
    </div>
  </div>
</div>
</body>
</html>`;
}

// ─── SEND HELPERS ───────────────────────────────────────────────────
async function sendClientThankYou(quote) {
  const html = clientThankYouTemplate(quote);
  return transporter.sendMail({
    from: `"${process.env.EMAIL_FROM_NAME || 'Dahlak Furniture'}" <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
    to:   `"${quote.name}" <${quote.email}>`,
    subject: `Thank You ${quote.name.split(' ')[0]} — We've Received Your Furniture Request`,
    html,
  });
}

async function sendAdminNotification(quote) {
  const html = adminNotificationTemplate(quote);
  return transporter.sendMail({
    from: `"Dahlak Website" <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
    to:   process.env.ADMIN_EMAIL || process.env.SMTP_USER,
    subject: `[NEW LEAD] ${quote.name} — ${quote.project_type || 'Quote Request'} · DF-${String(quote.id).padStart(5,'0')}`,
    html,
  });
}

module.exports = { sendClientThankYou, sendAdminNotification };
