import { test, expect } from '@playwright/test';
import { createCart, getFirstVariantId, addLineItem, startStripeSession, prepareCheckout, completeCart } from './support/store-api';
import { getPaymentIntent, confirmPaymentIntent } from './support/stripe-api';
import { createCapturedOrder } from './support/checkout';
import { getOrderPayment } from './support/admin-api';

test('PAG-02 approved card authorizes the payment without capturing it', async ({ request }) => {
    const cartId = await createCart(request);
    const variantId = await getFirstVariantId(request);
    await addLineItem(request, cartId, variantId, 2);
    const cart = await prepareCheckout(request, cartId);
    const session = await startStripeSession(request, cartId);
    const confirmResponse = await confirmPaymentIntent(request, session.data.id, 'pm_card_visa');
    expect(confirmResponse.status()).toBe(200);
    const completeResponse = await completeCart(request, cartId);
    expect(completeResponse.status()).toBe(200);
    const completeBody = await completeResponse.json();
    expect(completeBody.type).toBe('order');
    expect(completeBody.order.total).toBe(cart.total);
    const paymentIntent = await getPaymentIntent(request, session.data.id);
    expect(paymentIntent.status).toBe('requires_capture');
    expect(paymentIntent.amount_capturable).toBe(Math.round(cart.total * 100));
});

test('REC-01 declined card leaves no authorized payment', async ({ request }) => {
    const cartId = await createCart(request);
    const variantId = await getFirstVariantId(request);
    await addLineItem(request, cartId, variantId, 2);
    await prepareCheckout(request, cartId);
    const session = await startStripeSession(request, cartId);
    const confirmResponse = await confirmPaymentIntent(request, session.data.id, 'pm_card_visa_chargeDeclined');
    expect(confirmResponse.status()).toBe(402);
    const paymentIntent = await getPaymentIntent(request, session.data.id);
    expect(paymentIntent.status).toBe('requires_payment_method');
    expect(paymentIntent.amount_capturable).toBe(0);
    const completeResponse = await completeCart(request, cartId);
    expect(completeResponse.status()).toBe(400);
    const completeBody = await completeResponse.json();
    expect(completeBody.type).toBe('not_allowed');
    expect(completeBody.message).toContain('not authorized');
});

test('TDS-04 payment pending 3D Secure cannot complete the cart', async ({ request }) => {
    const cartId = await createCart(request);
    const variantId = await getFirstVariantId(request);
    await addLineItem(request, cartId, variantId, 2);
    await prepareCheckout(request, cartId);
    const session = await startStripeSession(request, cartId);
    const confirmResponse = await confirmPaymentIntent(request, session.data.id, 'pm_card_threeDSecure2Required');
    expect(confirmResponse.status()).toBe(200);
    const paymentIntent = await getPaymentIntent(request, session.data.id);
    expect(paymentIntent.status).toBe('requires_action');
    const completeResponse = await completeCart(request, cartId);
    expect(completeResponse.status()).toBe(400);
    const completeBody = await completeResponse.json();
    expect(completeBody.type).toBe('not_allowed');
    expect(completeBody.message).toContain('not authorized');
});

test('PAG-03 resending cart completion does not create another order', async ({ request }) => {
    const { cartId, session, order, adminHeaders, payment } = await createCapturedOrder(request);
    const resendResponse = await completeCart(request, cartId);
    expect(resendResponse.status()).toBe(200);
    const resendBody = await resendResponse.json();
    expect(resendBody.type).toBe('order');
    expect(resendBody.order.id).toBe(order.id);

    const paymentIntent = await getPaymentIntent(request, session.data.id);
    expect(paymentIntent.amount_received).toBe(3000);

    const paymentAfter = await getOrderPayment(request, adminHeaders, order.id);
    expect(paymentAfter.captures).toHaveLength(1);
});