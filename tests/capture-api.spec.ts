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