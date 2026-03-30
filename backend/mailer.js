// mailer.js  —  Nodemailer service + branded email templates
'use strict';

require('dotenv').config();
const nodemailer = require('nodemailer');

// ── SMTP transporter ──────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST || 'smtp.gmail.com',
  port:   parseInt(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',   // false = STARTTLS on port 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  tls: { rejectUnauthorized: process.env.NODE_ENV === 'production' },
});

// Verify SMTP on startup (non-fatal)
transporter.verify().then(() => {
  console.log('✅  SMTP ready  →', process.env.SMTP_HOST);
}).catch(err => {
  console.warn('⚠️   SMTP not ready:', err.message, '(emails will not send until fixed)');
});

// ── Shared brand variables ────────────────────────────────────
const BRAND = {
  name:    process.env.EMAIL_FROM_NAME || 'Dahlak Furniture',
  from:    process.env.EMAIL_FROM      || process.env.SMTP_USER,
  admin:   process.env.SMTP_USER     || process.env.SMTP_USER,
  phone:   process.env.CONTACT_PHONE   || '+254 795 620 857',
  wa:      process.env.CONTACT_WHATSAPP|| '254713929292',
  email:   process.env.CONTACT_EMAIL   || 'furnituredahlak@gmail.com',
  address: process.env.CONTACT_ADDRESS || 'Industrial Area, Nairobi, Kenya',
  site:    process.env.BASE_URL        || 'https://www.dahlakfurniture.com',
};

// ── Shared CSS ────────────────────────────────────────────────
const CSS = `
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Arial,Helvetica,sans-serif;background:#F5F0E8;color:#1A1A1A;-webkit-text-size-adjust:100%}
  .wrap{max-width:620px;margin:0 auto;padding:28px 16px}
  .card{background:#fff;border-radius:6px;overflow:hidden;box-shadow:0 4px 24px rgba(45,90,61,.1)}
  .hdr{background:#1e3f2b;padding:32px 40px;text-align:center}
  .hdr-name{font-size:22px;color:#fff;font-weight:700;letter-spacing:.5px}
  .hdr-sub{font-size:10px;color:rgba(255,255,255,.45);letter-spacing:3px;text-transform:uppercase;margin-top:4px}
  .gold{height:4px;background:linear-gradient(90deg,#C9A84C,#E4C97E,#C9A84C)}
  .body{padding:36px 40px}
  .badge{display:inline-block;background:#F0FDF4;border:1px solid #BBF7D0;color:#16A34A;
         padding:4px 14px;border-radius:100px;font-size:11px;font-weight:700;letter-spacing:.5px}
  h1{font-size:26px;color:#2D5A3D;margin:18px 0 12px;line-height:1.25}
  .lead{font-size:16px;color:#4A4A4A;line-height:1.75;font-weight:300;margin-bottom:26px}
  .info{background:#F5F0E8;border-left:4px solid #C9A84C;border-radius:0 4px 4px 0;
        padding:18px 22px;margin-bottom:26px}
  .info-row{display:flex;gap:14px;margin-bottom:9px}
  .info-row:last-child{margin-bottom:0}
  .lbl{font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;
       color:#7A7A7A;min-width:90px;padding-top:2px}
  .val{font-size:14px;color:#1A1A1A;font-weight:500}
  h2{font-size:17px;color:#1A1A1A;margin-bottom:16px}
  .step{display:flex;gap:14px;margin-bottom:16px;align-items:flex-start}
  .snum{width:32px;height:32px;background:#2D5A3D;border-radius:50%;display:flex;
        align-items:center;justify-content:center;color:#fff;font-weight:700;
        font-size:13px;flex-shrink:0}
  .stxt strong{display:block;font-size:14px;color:#1A1A1A;margin-bottom:3px}
  .stxt span{font-size:13px;color:#7A7A7A}
  .divider{height:1px;background:#F0EBE0;margin:24px 0}
  .btn{display:inline-block;padding:13px 28px;border-radius:3px;font-size:12px;
       font-weight:700;letter-spacing:1.5px;text-transform:uppercase;text-decoration:none;
       margin:0 8px 8px 0}
  .btn-green{background:#2D5A3D;color:#fff}
  .btn-wa{background:#25D366;color:#fff}
  .btn-gold{background:#C9A84C;color:#1e3f2b}
  .ftr{background:#FAFAFA;border-top:1px solid #F0EBE0;padding:20px 40px;
       font-size:12px;color:#7A7A7A;text-align:center;line-height:1.8}
  .ftr a{color:#2D5A3D;text-decoration:none}
  .alert-box{display:inline-block;background:#EFF6FF;border:1px solid #BFDBFE;
             color:#1D4ED8;padding:4px 14px;border-radius:100px;
             font-size:11px;font-weight:700;letter-spacing:.5px}
</style>`;

// ══════════════════════════════════════════════════════════════
// TEMPLATE — Client Thank-You Email
// ══════════════════════════════════════════════════════════════
function clientThankYouTemplate(q) {
  const waUrl  = `https://wa.me/${BRAND.wa}`;
  const portUrl = `${BRAND.site}/portfolio`;
  const ref    = `DF-${String(q.id).padStart(5,'0')}`;

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Thank You — ${BRAND.name}</title>${CSS}</head>
<body>
<div class="wrap">
  <div class="card">

    <div class="hdr">
      <div class="hdr-name">${BRAND.name}</div>
      <div class="hdr-sub">Est. 1991 · Nairobi, Kenya</div>
    </div>
    <div class="gold"></div>

    <div class="body">
      <div class="badge">✓ Request Received</div>
      <h1>Thank You, ${q.name.split(' ')[0]}!</h1>
      <p class="lead">
        Your project enquiry has been received and logged under reference
        <strong>${ref}</strong>. Our team will contact you within
        <strong>24 hours</strong> to discuss your requirements and prepare
        a tailored furniture proposal.
      </p>

      <div class="info">
        <div class="info-row"><span class="lbl">Reference</span><span class="val">${ref}</span></div>
        <div class="info-row"><span class="lbl">Project</span><span class="val">${q.project_type || '—'}</span></div>
        <div class="info-row"><span class="lbl">Scale</span><span class="val">${q.project_size || '—'}</span></div>
        <div class="info-row"><span class="lbl">Your Phone</span><span class="val">${q.phone}</span></div>
      </div>

      <h2>What Happens Next</h2>
      <div class="step">
        <div class="snum">1</div>
        <div class="stxt">
          <strong>Our team reviews your requirements</strong>
          <span>We'll assign a dedicated project consultant to your enquiry.</span>
        </div>
      </div>
      <div class="step">
        <div class="snum">2</div>
        <div class="stxt">
          <strong>We contact you within 24 hours</strong>
          <span>Expect a call or WhatsApp to ${q.phone} from our team.</span>
        </div>
      </div>
      <div class="step">
        <div class="snum">3</div>
        <div class="stxt">
          <strong>Receive your custom furniture proposal</strong>
          <span>A full pricing and design proposal tailored to your project and budget.</span>
        </div>
      </div>

      <div class="divider"></div>

      <p style="font-size:14px;color:#4A4A4A;margin-bottom:20px">
        Need to reach us sooner? View our completed projects or chat with us directly on WhatsApp.
      </p>
      <a href="${portUrl}" class="btn btn-green">View Projects</a>
      <a href="${waUrl}"   class="btn btn-wa">💬 WhatsApp Us</a>
    </div>

    <div class="ftr">
      <strong>${BRAND.name}</strong> &nbsp;·&nbsp; ${BRAND.address}<br/>
      📞 ${BRAND.phone} &nbsp;·&nbsp; ✉️ <a href="mailto:${BRAND.email}">${BRAND.email}</a><br/>
      <a href="${BRAND.site}">${BRAND.site.replace('https://','')}</a>
      <p style="margin-top:10px;font-size:10px;color:#aaa">
        You're receiving this because you submitted a quote request on our website.
        If this was a mistake, please ignore this email.
      </p>
    </div>

  </div>
</div>
</body>
</html>`;
}

// ══════════════════════════════════════════════════════════════
// TEMPLATE — Admin Notification Email
// ══════════════════════════════════════════════════════════════
function adminNotificationTemplate(q) {
  const ref      = `DF-${String(q.id).padStart(5,'0')}`;
  const dashUrl  = `${BRAND.site}/?admin=true`;
  const callUrl  = `tel:${q.phone.replace(/\s/g,'')}`;

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>New Quote — ${BRAND.name} Admin</title>${CSS}</head>
<body>
<div class="wrap">
  <div class="card">

    <div class="hdr" style="background:#1e3f2b">
      <div class="hdr-name">New Quote Request</div>
      <div class="hdr-sub">${BRAND.name} · Ref ${ref}</div>
    </div>
    <div class="gold"></div>

    <div class="body">
      <div class="alert-box">🔔 Action Required — Respond within 24 hours</div>
      <h1 style="font-size:21px">A new project enquiry has been submitted</h1>

      <div class="info">
        <div class="info-row"><span class="lbl">Name</span><span class="val"><strong>${q.name}</strong></span></div>
        ${q.company ? `<div class="info-row"><span class="lbl">Company</span><span class="val">${q.company}</span></div>` : ''}
        <div class="info-row"><span class="lbl">Phone</span><span class="val"><a href="${callUrl}" style="color:#2D5A3D">${q.phone}</a></span></div>
        <div class="info-row"><span class="lbl">Email</span><span class="val"><a href="mailto:${q.email}" style="color:#2D5A3D">${q.email}</a></span></div>
        <div class="info-row"><span class="lbl">Project</span><span class="val">${q.project_type || '—'}</span></div>
        <div class="info-row"><span class="lbl">Scale</span><span class="val">${q.project_size || '—'}</span></div>
        ${q.notes ? `<div class="info-row"><span class="lbl">Notes</span><span class="val">${q.notes}</span></div>` : ''}
        ${q.utm_source ? `<div class="info-row"><span class="lbl">Source</span><span class="val">${q.utm_source}${q.utm_medium ? ' / '+q.utm_medium : ''}${q.utm_campaign ? ' / '+q.utm_campaign : ''}</span></div>` : ''}
        <div class="info-row"><span class="lbl">Reference</span><span class="val">${ref}</span></div>
        <div class="info-row"><span class="lbl">Submitted</span><span class="val">${new Date().toLocaleString('en-KE',{timeZone:'Africa/Nairobi'})}</span></div>
      </div>

      <a href="${dashUrl}"  class="btn btn-green">Open Admin Dashboard</a>
      <a href="${callUrl}"  class="btn btn-gold">📞 Call Now</a>
      <a href="https://wa.me/${BRAND.wa}?text=Hi%20${encodeURIComponent(q.name)}%2C%20following%20up%20on%20your%20furniture%20enquiry%20${ref}" class="btn btn-wa">💬 WhatsApp Client</a>
    </div>

    <div class="ftr">
      This is an automated notification from the Dahlak Furniture website.<br/>
      <a href="${dashUrl}">${BRAND.site.replace('https://','')}</a>
    </div>

  </div>
</div>
</body>
</html>`;
}

// ══════════════════════════════════════════════════════════════
// SEND HELPERS
// ══════════════════════════════════════════════════════════════
async function sendClientThankYou(quote) {
  return transporter.sendMail({
    from:    `"${BRAND.name}" <${BRAND.from}>`,
    to:      `"${quote.name}" <${quote.email}>`,
    subject: `Thank You ${quote.name.split(' ')[0]} — We've Received Your Furniture Request (DF-${String(quote.id).padStart(5,'0')})`,
    html:    clientThankYouTemplate(quote),
  });
}

async function sendAdminNotification(quote) {
  return transporter.sendMail({
    from:    `"${BRAND.name} Website" <${BRAND.from}>`,
    to:      BRAND.admin,
    subject: `[NEW LEAD] ${quote.name} — ${quote.project_type || 'Quote Request'} · DF-${String(quote.id).padStart(5,'0')}`,
    html:    adminNotificationTemplate(quote),
  });
}

module.exports = { sendClientThankYou, sendAdminNotification };
