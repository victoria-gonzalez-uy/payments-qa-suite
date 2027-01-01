import { test, expect } from '@playwright/test';
import { createAuthorizedOrder } from './support/checkout';
import { getAdminHeaders, getOrderPayment, capturePayment } from './support/admin-api';
import { getPaymentIntent } from './support/stripe-api';

test('CAP-02 full capture is recorded in Medusa and Stripe', async ({ request }) => {
    const { cart, session, order } = await createAuthorizedOrder(request);
    const adminHeaders = await getAdminHeaders(request);
    const payment = await getOrderPayment(request, adminHeaders, order.id);

    const captureResponse = await capturePayment(request, adminHeaders, payment.id, payment.amount);
    expect(captureResponse.status()).toBe(200);
    const captureBody = await captureResponse.json();
    expect(captureBody.payment.captured_at).not.toBeNull();
    expect(captureBody.payment.captures).toHaveLength(1);
    expect(captureBody.payment.captures[0].amount).toBe(cart.total);

    const paymentIntent = await getPaymentIntent(request, session.data.id);
    expect(paymentIntent.status).toBe('succeeded');
    expect(paymentIntent.amount_received).toBe(Math.round(cart.total * 100));
});

test('CAP-04 capturing more than authorized is rejected', async ({ request }) => {
    const { cart, session, order } = await createAuthorizedOrder(request);
    const adminHeaders = await getAdminHeaders(request);
    const payment = await getOrderPayment(request, adminHeaders, order.id);

    const captureResponse = await capturePayment(request, adminHeaders, payment.id, payment.amount + 1);
    expect(captureResponse.status()).toBe(400);
    const captureBody = await captureResponse.json();
    expect(captureBody.type).toBe('invalid_data');
    expect(captureBody.message).toContain('cannot capture more');

    const paymentIntent = await getPaymentIntent(request, session.data.id);
    expect(paymentIntent.status).toBe('requires_capture');
    expect(paymentIntent.amount_received).toBe(0);

    const paymentAfter = await getOrderPayment(request, adminHeaders, order.id);
    expect(paymentAfter.captured_at).toBeNull();
    expect(paymentAfter.captures).toHaveLength(0);
});

test('CAP-07 capturing twice does not charge twice', async ({ request }) => {
    const { cart, session, order } = await createAuthorizedOrder(request);
    const adminHeaders = await getAdminHeaders(request);
    const payment = await getOrderPayment(request, adminHeaders, order.id);

    const firstCaptureResponse = await capturePayment(request, adminHeaders, payment.id, payment.amount);
    expect(firstCaptureResponse.status()).toBe(200);
    const secondCaptureResponse = await capturePayment(request, adminHeaders, payment.id, payment.amount);
    const firstCaptureBody = await firstCaptureResponse.json();
    expect(secondCaptureResponse.status()).toBe(200);
    const secondCaptureBody = await secondCaptureResponse.json();
    expect(secondCaptureBody.payment.captures).toHaveLength(1);
    expect(secondCaptureBody.payment.captures[0].id).toBe(firstCaptureBody.payment.captures[0].id);

    const paymentIntent = await getPaymentIntent(request, session.data.id);
    expect(paymentIntent.amount_received).toBe(Math.round(cart.total * 100));

    const paymentAfter = await getOrderPayment(request, adminHeaders, order.id);
    expect(paymentAfter.captures).toHaveLength(1);
});