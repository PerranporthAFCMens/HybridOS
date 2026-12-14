import { describe, expect, it } from 'vitest';
import { packPaymentProblem, paymentMethodId, safeEqual, sign, subscriptionIdOf, verifySignature } from '../../supabase/functions/stripe-webhook/index';

const secret = 'whsec_test_123';
const body = JSON.stringify({ id: 'evt_1', type: 'invoice.paid' });

describe('the Stripe signature check', () => {
  it('accepts a correctly signed, recent request', async () => {
    const t = 1_800_000_000;
    const header = `t=${t},v1=${await sign(body, secret, t)}`;
    expect(await verifySignature(body, header, secret, t + 10)).toBe(true);
  });
  it('accepts any one of several signatures', async () => {
    const t = 1_800_000_000;
    const header = `t=${t},v1=deadbeef,v1=${await sign(body, secret, t)}`;
    expect(await verifySignature(body, header, secret, t)).toBe(true);
  });
  it('refuses a changed body', async () => {
    const t = 1_800_000_000;
    const header = `t=${t},v1=${await sign(body, secret, t)}`;
    expect(await verifySignature(body + ' ', header, secret, t)).toBe(false);
  });
  it('refuses the wrong secret', async () => {
    const t = 1_800_000_000;
    const header = `t=${t},v1=${await sign(body, 'whsec_other', t)}`;
    expect(await verifySignature(body, header, secret, t)).toBe(false);
  });
  it('refuses an old request (a captured one replayed later)', async () => {
    const t = 1_800_000_000;
    const header = `t=${t},v1=${await sign(body, secret, t)}`;
    expect(await verifySignature(body, header, secret, t + 301)).toBe(false);
    expect(await verifySignature(body, header, secret, t + 300)).toBe(true);
  });
  it('refuses a missing or broken header, body or secret', async () => {
    expect(await verifySignature(body, '', secret, 1)).toBe(false);
    expect(await verifySignature(body, 'rubbish', secret, 1)).toBe(false);
    expect(await verifySignature(body, 't=abc,v1=ff', secret, 1)).toBe(false);
    expect(await verifySignature(body, 't=1800000000', secret, 1_800_000_000)).toBe(false);
    expect(await verifySignature('', 't=1800000000,v1=ff', secret, 1_800_000_000)).toBe(false);
    expect(await verifySignature(body, 't=1800000000,v1=ff', '', 1_800_000_000)).toBe(false);
  });
  it('compares text without stopping at the first difference', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('reading an invoice', () => {
  it('finds the subscription in either shape', () => {
    expect(subscriptionIdOf({ parent: { subscription_details: { subscription: 'sub_new' } } })).toBe('sub_new');
    expect(subscriptionIdOf({ subscription: 'sub_old' })).toBe('sub_old');
    expect(subscriptionIdOf({ subscription: { id: 'sub_obj' } })).toBe('sub_obj');
    expect(subscriptionIdOf({})).toBe('');
  });
  it('keeps only the Stripe token of a payment method, never anything about the card', () => {
    expect(paymentMethodId('pm_1AbC')).toBe('pm_1AbC');
    expect(paymentMethodId({ id: 'pm_2', card: { brand: 'mastercard', last4: '4444' } })).toBe('pm_2');
    expect(paymentMethodId(undefined)).toBe('');
  });
});

describe('a paid class pack is only given through the gym\'s own Stripe account', () => {
  it('accepts a payment through the gym\'s own account', () => {
    expect(packPaymentProblem('acct_gymA', 'acct_gymA')).toBeNull();
  });
  it('refuses a payment made through another gym\'s account', () => {
    expect(packPaymentProblem('acct_gymB', 'acct_gymA')).not.toBeNull();
  });
  it('refuses a payment that names no Stripe account', () => {
    expect(packPaymentProblem('', 'acct_gymA')).not.toBeNull();
  });
  it('refuses when the gym has no Stripe account', () => {
    expect(packPaymentProblem('acct_gymA', '')).not.toBeNull();
    expect(packPaymentProblem('', '')).not.toBeNull();
  });
});
