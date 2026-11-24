import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOutlookComposeUrl,
  buildCopyText,
  isValidVerificationCode,
} from '../../utils/outlookCompose.js';

describe('ReverseVerificationActions Component Logic Tests', () => {
  test('code validation enforces 6 digits', () => {
    assert.equal(isValidVerificationCode('261025'), true);
    assert.equal(isValidVerificationCode('12345'), false);
    assert.equal(isValidVerificationCode('1234567'), false);
    assert.equal(isValidVerificationCode(''), false);
  });

  test('generates valid Outlook compose URL for RegisterScreen props', () => {
    const props = {
      code: '345678',
      targetEmail: 'eueschedulesync@gmail.com',
      subject: 'EUE Verify 345678',
      body: 'Verify my EUE account: 345678',
      mailtoUrl: 'mailto:eueschedulesync@gmail.com?subject=EUE%20Verify%20345678',
    };

    const url = buildOutlookComposeUrl(props);
    assert.ok(url);
    assert.ok(url.startsWith('https://outlook.office.com/mail/deeplink/compose?'));
    assert.ok(url.includes('to=eueschedulesync%40gmail.com'));
    assert.ok(url.includes('subject=EUE%20Verify%20345678'));
    assert.ok(url.includes('body=Verify%20my%20EUE%20account%3A%20345678'));
  });

  test('generates valid Outlook compose URL for LoginScreen Forgot Password props', () => {
    const props = {
      code: '890123',
      targetEmail: 'eueschedulesync@gmail.com',
      subject: 'EUE Password Reset 890123',
      body: 'Reset my EUE password: 890123',
      mailtoUrl: 'mailto:eueschedulesync@gmail.com?subject=EUE%20Password%20Reset%20890123',
    };

    const url = buildOutlookComposeUrl(props);
    assert.ok(url);
    assert.ok(url.includes('to=eueschedulesync%40gmail.com'));
    assert.ok(url.includes('subject=EUE%20Password%20Reset%20890123'));
    assert.ok(url.includes('body=Reset%20my%20EUE%20password%3A%20890123'));
  });

  test('clipboard copy text contains all required fields for manual copy', () => {
    const props = {
      code: '890123',
      targetEmail: 'eueschedulesync@gmail.com',
      subject: 'EUE Password Reset 890123',
      body: 'Reset my EUE password: 890123',
    };

    const text = buildCopyText(props);
    assert.ok(text.includes('To: eueschedulesync@gmail.com'));
    assert.ok(text.includes('Subject: EUE Password Reset 890123'));
    assert.ok(text.includes('Code: 890123'));
    assert.ok(text.includes('Body:\nReset my EUE password: 890123'));
  });
});
