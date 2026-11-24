import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  OUTLOOK_COMPOSE_HOST,
  OUTLOOK_COMPOSE_BASE,
  DEFAULT_TARGET_EMAIL,
  isValidVerificationCode,
  buildOutlookComposeUrl,
  buildCopyText,
} from '../outlookCompose.js';

describe('buildOutlookComposeUrl Unit Tests', () => {
  test('constants and host check', () => {
    assert.equal(OUTLOOK_COMPOSE_HOST, 'outlook.office.com');
    assert.equal(OUTLOOK_COMPOSE_BASE, 'https://outlook.office.com/mail/deeplink/compose');
    assert.equal(DEFAULT_TARGET_EMAIL, 'eueschedulesync@gmail.com');
  });

  test('validates 6-digit codes strictly', () => {
    assert.equal(isValidVerificationCode('123456'), true);
    assert.equal(isValidVerificationCode(654321), true);
    assert.equal(isValidVerificationCode('000000'), true);
    assert.equal(isValidVerificationCode(' 123456 '), true); // trimmed

    // Invalid cases
    assert.equal(isValidVerificationCode('12345'), false);
    assert.equal(isValidVerificationCode('1234567'), false);
    assert.equal(isValidVerificationCode('12345a'), false);
    assert.equal(isValidVerificationCode(''), false);
    assert.equal(isValidVerificationCode(null), false);
    assert.equal(isValidVerificationCode(undefined), false);
    assert.equal(isValidVerificationCode('12 345'), false);
  });

  test('returns null when verification code is invalid', () => {
    const url = buildOutlookComposeUrl({
      to: 'eueschedulesync@gmail.com',
      subject: 'EUE Verify 12345',
      body: 'Verify my account',
      code: '12345', // invalid: 5 digits
    });
    assert.equal(url, null);
  });

  test('constructs valid deeplink URL with proper %20 encoding for spaces', () => {
    const url = buildOutlookComposeUrl({
      to: 'eueschedulesync@gmail.com',
      subject: 'EUE Verify 261025',
      body: 'Verify my EUE account: 261025',
      code: '261025',
    });

    assert.ok(url);
    assert.ok(url.startsWith('https://outlook.office.com/mail/deeplink/compose?'));
    
    // Check parsed URL
    const parsed = new URL(url);
    assert.equal(parsed.host, 'outlook.office.com');
    assert.equal(parsed.pathname, '/mail/deeplink/compose');
    
    // Check parameters
    assert.equal(parsed.searchParams.get('to'), 'eueschedulesync@gmail.com');
    assert.equal(parsed.searchParams.get('subject'), 'EUE Verify 261025');
    assert.equal(parsed.searchParams.get('body'), 'Verify my EUE account: 261025');

    // Verify raw query string has %20 and NOT '+'
    assert.ok(url.includes('EUE%20Verify%20261025'));
    assert.ok(!url.includes('EUE+Verify'));
  });

  test('encodes newlines in body as %0D%0A', () => {
    const url = buildOutlookComposeUrl({
      to: 'eueschedulesync@gmail.com',
      subject: 'EUE Verify 261025',
      body: 'Line 1\nLine 2\r\nLine 3',
      code: '261025',
    });

    assert.ok(url);
    assert.ok(url.includes('%0D%0A'));
  });

  test('appends code to subject and body if omitted by caller', () => {
    const url = buildOutlookComposeUrl({
      to: 'eueschedulesync@gmail.com',
      subject: 'EUE Verification',
      body: 'Hello team',
      code: '987654',
    });

    assert.ok(url);
    const parsed = new URL(url);
    assert.ok(parsed.searchParams.get('subject').includes('987654'));
    assert.ok(parsed.searchParams.get('body').includes('987654'));
  });

  test('enforces length limit under 2,000 characters', () => {
    const hugeBody = 'A'.repeat(2500);
    const url = buildOutlookComposeUrl({
      to: 'eueschedulesync@gmail.com',
      subject: 'EUE Verify 123456',
      body: hugeBody,
      code: '123456',
    });

    assert.equal(url, null); // rejected because it exceeds 2000 chars
  });

  test('does not include tokens, passwords, or login_hint in the URL', () => {
    const url = buildOutlookComposeUrl({
      to: 'eueschedulesync@gmail.com',
      subject: 'EUE Verify 123456',
      body: 'Verify my account',
      code: '123456',
    });

    assert.ok(url);
    assert.ok(!url.includes('token'));
    assert.ok(!url.includes('password'));
    assert.ok(!url.includes('login_hint'));
  });

  test('buildCopyText formats all fields legibly', () => {
    const copyText = buildCopyText({
      to: 'eueschedulesync@gmail.com',
      subject: 'EUE Verify 123456',
      body: 'Verify my EUE account: 123456',
      code: '123456',
    });

    assert.ok(copyText.includes('To: eueschedulesync@gmail.com'));
    assert.ok(copyText.includes('Subject: EUE Verify 123456'));
    assert.ok(copyText.includes('Code: 123456'));
    assert.ok(copyText.includes('Body:\nVerify my EUE account: 123456'));
  });
});
