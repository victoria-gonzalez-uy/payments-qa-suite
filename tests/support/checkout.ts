import { APIRequestContext, expect } from '@playwright/test';
import { createCart, getFirstVariantId, addLineItem, prepareCheckout, startStripeSession, completeCart } from './store-api';
import { confirmPaymentIntent } from './stripe-api';
import { getAdminHeaders, getOrderPayment, capturePayment } from './admin-api';

export async function createAuthorizedOrder(request: APIRequestContext) {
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
    return { cartId, cart, session, order: completeBody.order };
}

export async function createCapturedOrder(request: APIRequestContext) {
    const { cartId, cart, session, order } = await createAuthorizedOrder(request);
    const adminHeaders = await getAdminHeaders(request);
    const payment = await getOrderPayment(request, adminHeaders, order.id);
    const captureResponse = await capturePayment(request, adminHeaders, payment.id, payment.amount);
    expect(captureResponse.status()).toBe(200);
    return { cartId, cart, session, order, adminHeaders, payment };
}