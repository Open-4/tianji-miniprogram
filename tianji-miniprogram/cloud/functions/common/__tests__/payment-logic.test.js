/**
 * Tests for real payment logic hardening
 * Tests: verifySignature (MD5 + HMAC-SHA256), isValidOrderNo, generateOrderNo format
 */

const { describe, it } = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');

const { verifySignature, isValidOrderNo, generateOrderNo } = require('../pay-utils');

// ─── verifySignature Tests ──────────────────────────────────────────────────

describe('verifySignature', () => {
  const apiKey = 'test_api_key_12345';

  function buildSignedEvent(params, key, signType) {
    const effectiveSignType = signType || 'MD5';
    const withSignType = { ...params, signType: effectiveSignType };
    const filtered = {};
    for (const [k, v] of Object.entries(withSignType)) {
      if (v !== '' && v !== undefined && v !== null) {
        filtered[k] = v;
      }
    }
    const sortedKeys = Object.keys(filtered).sort();
    const stringA = sortedKeys.map(k => `${k}=${filtered[k]}`).join('&');
    const stringSignTemp = `${stringA}&key=${key}`;

    let sign;
    if (effectiveSignType === 'HMAC-SHA256') {
      sign = crypto.createHmac('sha256', key).update(stringSignTemp, 'utf8').digest('hex').toUpperCase();
    } else {
      sign = crypto.createHash('md5').update(stringSignTemp, 'utf8').digest('hex').toUpperCase();
    }

    return { ...withSignType, sign };
  }

  describe('MD5 signature verification', () => {
    it('verifies a valid MD5 signature', () => {
      const event = buildSignedEvent({
        outTradeNo: 'TJ20260706000001',
        resultCode: 'SUCCESS',
        returnCode: 'SUCCESS',
        totalFee: 300,
        nonceStr: 'abc123'
      }, apiKey, 'MD5');

      assert.strictEqual(verifySignature(event, apiKey), true);
    });

    it('rejects tampered data with wrong MD5 signature', () => {
      const event = buildSignedEvent({
        outTradeNo: 'TJ20260706000001',
        resultCode: 'SUCCESS',
        returnCode: 'SUCCESS',
        totalFee: 300,
        nonceStr: 'abc123'
      }, apiKey, 'MD5');

      event.totalFee = 999;
      assert.strictEqual(verifySignature(event, apiKey), false);
    });

    it('rejects when using wrong API key', () => {
      const event = buildSignedEvent({
        outTradeNo: 'TJ20260706000001',
        resultCode: 'SUCCESS',
        totalFee: 300
      }, apiKey, 'MD5');

      assert.strictEqual(verifySignature(event, 'wrong_key'), false);
    });
  });

  describe('HMAC-SHA256 signature verification', () => {
    it('verifies a valid HMAC-SHA256 signature', () => {
      const event = buildSignedEvent({
        outTradeNo: 'TJ20260706000002',
        resultCode: 'SUCCESS',
        returnCode: 'SUCCESS',
        totalFee: 1500,
        nonceStr: 'def456'
      }, apiKey, 'HMAC-SHA256');

      assert.strictEqual(verifySignature(event, apiKey), true);
    });

    it('rejects tampered data with wrong HMAC-SHA256 signature', () => {
      const event = buildSignedEvent({
        outTradeNo: 'TJ20260706000002',
        resultCode: 'SUCCESS',
        totalFee: 1500,
        nonceStr: 'def456'
      }, apiKey, 'HMAC-SHA256');

      event.outTradeNo = 'TJ20260706999999';
      assert.strictEqual(verifySignature(event, apiKey), false);
    });
  });

  describe('edge cases', () => {
    it('returns false when sign field is missing', () => {
      const event = { outTradeNo: 'TJ20260706000001', resultCode: 'SUCCESS' };
      assert.strictEqual(verifySignature(event, apiKey), false);
    });

    it('returns false when sign is empty string', () => {
      const event = { outTradeNo: 'TJ20260706000001', sign: '' };
      assert.strictEqual(verifySignature(event, apiKey), false);
    });

    it('filters out empty/null/undefined values before signing', () => {
      const params = {
        outTradeNo: 'TJ20260706000003',
        resultCode: 'SUCCESS',
        emptyField: '',
        nullField: null,
        undefField: undefined
      };
      const event = buildSignedEvent(params, apiKey, 'MD5');
      assert.strictEqual(verifySignature(event, apiKey), true);
    });

    it('handles sign_type alias (snake_case)', () => {
      const params = {
        outTradeNo: 'TJ20260706000004',
        resultCode: 'SUCCESS',
        totalFee: 500,
        sign_type: 'HMAC-SHA256'
      };
      const sortedKeys = Object.keys(params).sort();
      const stringA = sortedKeys.map(k => `${k}=${params[k]}`).join('&');
      const stringSignTemp = `${stringA}&key=${apiKey}`;
      const sign = crypto.createHmac('sha256', apiKey).update(stringSignTemp, 'utf8').digest('hex').toUpperCase();

      const event = { ...params, sign };
      assert.strictEqual(verifySignature(event, apiKey), true);
    });

    it('defaults to MD5 when signType is not specified', () => {
      const params = {
        outTradeNo: 'TJ20260706000005',
        resultCode: 'SUCCESS',
        totalFee: 200
      };
      const filtered = {};
      for (const [k, v] of Object.entries(params)) {
        if (v !== '' && v !== undefined && v !== null) filtered[k] = v;
      }
      const sortedKeys = Object.keys(filtered).sort();
      const stringA = sortedKeys.map(k => `${k}=${filtered[k]}`).join('&');
      const stringSignTemp = `${stringA}&key=${apiKey}`;
      const sign = crypto.createHash('md5').update(stringSignTemp, 'utf8').digest('hex').toUpperCase();

      const event = { ...params, sign };
      assert.strictEqual(verifySignature(event, apiKey), true);
    });
  });
});

// ─── isValidOrderNo Tests ───────────────────────────────────────────────────

describe('isValidOrderNo', () => {
  it('accepts valid order number format (TJ + 14 digits)', () => {
    assert.strictEqual(isValidOrderNo('TJ20260706123456'), true);
  });

  it('accepts all-zeros random part', () => {
    assert.strictEqual(isValidOrderNo('TJ20260706000000'), true);
  });

  it('accepts all-nines random part', () => {
    assert.strictEqual(isValidOrderNo('TJ20260706999999'), true);
  });

  it('rejects order number without TJ prefix', () => {
    assert.strictEqual(isValidOrderNo('XX20260706123456'), false);
  });

  it('rejects lowercase tj prefix', () => {
    assert.strictEqual(isValidOrderNo('tj20260706123456'), false);
  });

  it('rejects order number with wrong length', () => {
    assert.strictEqual(isValidOrderNo('TJ2026070612345'), false);
    assert.strictEqual(isValidOrderNo('TJ202607061234567'), false);
  });

  it('rejects order number with non-digit characters', () => {
    assert.strictEqual(isValidOrderNo('TJ2026070612345A'), false);
    assert.strictEqual(isValidOrderNo('TJ2026070612345 '), false);
  });

  it('rejects null and undefined', () => {
    assert.strictEqual(isValidOrderNo(null), false);
    assert.strictEqual(isValidOrderNo(undefined), false);
  });

  it('rejects non-string types', () => {
    assert.strictEqual(isValidOrderNo(12345), false);
    assert.strictEqual(isValidOrderNo({}), false);
  });

  it('rejects empty string', () => {
    assert.strictEqual(isValidOrderNo(''), false);
  });
});

// ─── generateOrderNo format compatibility ───────────────────────────────────

describe('generateOrderNo format compatibility', () => {
  it('generated order numbers pass isValidOrderNo validation', () => {
    for (let i = 0; i < 50; i++) {
      const orderNo = generateOrderNo();
      assert.strictEqual(isValidOrderNo(orderNo), true, `Failed for: ${orderNo}`);
    }
  });

  it('generated order numbers are exactly 16 characters', () => {
    const orderNo = generateOrderNo();
    assert.strictEqual(orderNo.length, 16);
  });
});
