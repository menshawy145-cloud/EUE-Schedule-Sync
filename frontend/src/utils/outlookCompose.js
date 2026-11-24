/**
 * Helper to construct the Microsoft Outlook on the Web deeplink compose URL.
 * Hardcoded endpoint: https://outlook.office.com/mail/deeplink/compose
 */

export const OUTLOOK_COMPOSE_HOST = 'outlook.office.com';
export const OUTLOOK_COMPOSE_BASE = 'https://outlook.office.com/mail/deeplink/compose';
export const DEFAULT_TARGET_EMAIL = 'eueschedulesync@gmail.com';

/**
 * Validates a 6-digit numeric verification code.
 * @param {string|number} code 
 * @returns {boolean}
 */
export const isValidVerificationCode = (code) => {
  if (typeof code !== 'string' && typeof code !== 'number') return false;
  return /^\d{6}$/.test(String(code).trim());
};

/**
 * Builds the Microsoft Outlook on the Web compose deeplink.
 * 
 * @param {Object} params
 * @param {string} [params.to] - Target mailbox (defaults to eueschedulesync@gmail.com)
 * @param {string} params.subject - Email subject containing the 6-digit code
 * @param {string} params.body - Email body containing the 6-digit code
 * @param {string} params.code - 6-digit verification code
 * @returns {string|null} - The validated URL or null if code is invalid or URL exceeds length limit.
 */
export const buildOutlookComposeUrl = ({ to, subject, body, code }) => {
  const codeStr = String(code || '').trim();
  if (!isValidVerificationCode(codeStr)) {
    return null;
  }

  const target = String(to || DEFAULT_TARGET_EMAIL).trim();
  const subj = String(subject || '').trim();
  let bodyContent = String(body || '').trim();

  // Ensure code is included in subject if not already present
  let finalSubject = subj;
  if (!finalSubject.includes(codeStr)) {
    finalSubject = finalSubject ? `${finalSubject} ${codeStr}` : `EUE Verify ${codeStr}`;
  }

  // Ensure code is included in body if not already present
  if (!bodyContent.includes(codeStr)) {
    bodyContent = bodyContent ? `${bodyContent}\nVerification Code: ${codeStr}` : `Verify my EUE account: ${codeStr}`;
  }

  // Normalize line breaks to CRLF so encodeURIComponent produces %0D%0A for Outlook web compose
  const normalizedBody = bodyContent.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');

  // encodeURIComponent naturally encodes spaces as %20 (never '+')
  const queryParams = [
    `to=${encodeURIComponent(target)}`,
    `subject=${encodeURIComponent(finalSubject)}`,
    `body=${encodeURIComponent(normalizedBody)}`,
  ];

  const fullUrl = `${OUTLOOK_COMPOSE_BASE}?${queryParams.join('&')}`;

  // Keep total URL strictly under 2,000 characters
  if (fullUrl.length >= 2000) {
    return null;
  }

  return fullUrl;
};

/**
 * Generates formatted clipboard text containing target email, subject, code, and body.
 */
export const buildCopyText = ({ to, subject, body, code }) => {
  const target = String(to || DEFAULT_TARGET_EMAIL).trim();
  const codeStr = String(code || '').trim();
  const subj = String(subject || '').trim();
  const bodyContent = String(body || '').trim();

  return `To: ${target}\nSubject: ${subj}\nCode: ${codeStr}\nBody:\n${bodyContent}`;
};
