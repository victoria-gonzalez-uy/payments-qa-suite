import { test, expect } from '@playwright/test';
import { createCart, getFirstVariantId, addLineItem, startStripeSession, prepareCheckout } from './support/store-api';
import { getPaymentIntent, confirmPaymentIntent } from './support/stripe-api';

test('PAG-02 approved card authorizes the payment without capturing it', async ({ request }) => { 
    const cartId = await createCart(request);
    const variantId = await getFirstVariantId(request);
    await addLineItem(request, cartId, variantId, 2);
    const cart = await prepareCheckout(request, cartId);
    const session = await startStripeSession(request, cartId);
    const confirmResponse = await confirmPaymentIntent(request, session.data.id, 'pm_card_visa');
    expect(confirmResponse.status()).toBe(200);
    const paymentIntent = await getPaymentIntent(request, session.data.id);
    expect(paymentIntent.status).toBe('requires_capture');
    expect(paymentIntent.amount_capturable).toBe(Math.round(cart.total * 100));
 })

 test('REC-01 declined card leaves no authorized payment', async ({ request }) => { 
    const cartId = await createCart(request);
    const variantId = await getFirstVariantId(request);
    const cart = await addLineItem(request, cartId, variantId, 2);
    const session = await startStripeSession(request, cartId);
    const confirmResponse = await confirmPaymentIntent(request, session.data.id, 'pm_card_visa_chargeDeclined');
    expect(confirmResponse.status()).toBe(402);
    const paymentIntent = await getPaymentIntent(request, session.data.id);
    expect(paymentIntent.status).toBe('requires_payment_method');
    expect(paymentIntent.amount_capturable).toBe(0);
  })