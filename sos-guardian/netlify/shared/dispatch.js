const crypto = require('crypto');
const twilio = require('twilio');

const jsonResponse = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

function isAuthorized(event) {
  const expectedToken = process.env.SOS_DISPATCH_TOKEN || '';
  const providedToken = String(event.headers?.authorization || '').replace(/^Bearer\s+/i, '');
  if (expectedToken.length < 32 || providedToken.length !== expectedToken.length) {
    return false;
  }

  const origin = event.headers?.origin;
  const allowedOrigin = process.env.SOS_ALLOWED_ORIGIN;
  if (!origin || !allowedOrigin || origin !== allowedOrigin) {
    return false;
  }

  const providedBuffer = Buffer.from(providedToken, 'utf8');
  const expectedBuffer = Buffer.from(expectedToken, 'utf8');
  return providedBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}

function isAllowedRecipient(phone) {
  const recipients = String(process.env.SOS_ALLOWED_RECIPIENTS || '')
    .split(',')
    .map((recipient) => recipient.trim())
    .filter(Boolean);
  return recipients.includes(phone);
}

exports.dispatch = async (event, channel) => {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }
  if (!isAuthorized(event)) {
    return jsonResponse(401, { error: 'Dispatch authorization failed.' });
  }

  let payload;
  try {
    const body = event.isBase64Encoded
      ? Buffer.from(event.body || '', 'base64').toString('utf8')
      : event.body || '';
    payload = JSON.parse(body);
  } catch {
    return jsonResponse(400, { error: 'Request body must be valid JSON.' });
  }

  const { to, body, testMode } = payload || {};
  if (typeof to !== 'string' || !/^\+[1-9]\d{6,14}$/.test(to)) {
    return jsonResponse(400, { error: 'A valid international phone number is required.' });
  }
  if (!isAllowedRecipient(to)) {
    return jsonResponse(403, { error: 'This number is not on the configured emergency-recipient allowlist.' });
  }

  const maxLength = channel === 'sms' ? 1600 : 4096;
  if (typeof body !== 'string' || !body.trim() || body.length > maxLength) {
    return jsonResponse(400, { error: `Message body must contain 1 to ${maxLength} characters.` });
  }
  if (testMode === true) {
    return jsonResponse(200, { success: true, testMode: true, simulated: true });
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const sender = channel === 'sms'
    ? process.env.TWILIO_PHONE_NUMBER
    : process.env.TWILIO_WHATSAPP_NUMBER;
  const validSender = channel === 'sms'
    ? typeof sender === 'string' && /^\+[1-9]\d{6,14}$/.test(sender)
    : typeof sender === 'string' && /^whatsapp:\+[1-9]\d{6,14}$/.test(sender);

  if (!accountSid || !authToken || !validSender) {
    return jsonResponse(503, { error: `${channel === 'sms' ? 'SMS' : 'WhatsApp'} dispatch is not configured.` });
  }

  try {
    const message = await twilio(accountSid, authToken).messages.create({
      body,
      from: sender,
      to: channel === 'sms' ? to : `whatsapp:${to}`,
    });
    return jsonResponse(200, { success: true, sid: message.sid, status: message.status });
  } catch (error) {
    console.error(`Twilio ${channel} dispatch failed:`, error.code || 'unknown error');
    return jsonResponse(502, {
      error: `Twilio could not accept the ${channel === 'sms' ? 'SMS' : 'WhatsApp'} message${error.code ? ` (code ${error.code})` : ''}.`,
    });
  }
};
