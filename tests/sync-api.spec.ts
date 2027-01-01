import { test, expect } from '@playwright/test';
import { createAuthorizedOrder } from './support/checkout';
import { getAdminHeaders, getOrderPayment } from './support/admin-api';
import { getPaymentIntent, capturePaymentIntent } from './support/stripe-api';
import { buildSignedWebhook, sendStripeWebhook } from './support/webhook';

test('SYN-03 replayed Stripe webhook does not duplicate the capture', async ({ request }) => {
    test.setTimeout(60000);
    const { cart, session, order } = await createAuthorizedOrder(request);
    const adminHeaders = await getAdminHeaders(request);
    await capturePaymentIntent(request, session.data.id);
    const paymentIntent = await getPaymentIntent(request, session.data.id);

    const event = { id: `evt_syn03_${Date.now()}`, object: 'event', type: 'payment_intent.succeeded', data: { object: paymentIntent } };
    const { payload, header } = buildSignedWebhook(event);

    const firstWebhookResponse = await sendStripeWebhook(request, payload, header);
    expect(firstWebhookResponse.status()).toBe(200);
    await expect.poll(async () => (await getOrderPayment(request, adminHeaders, order.id)).captures.length, { timeout: 20000 }).toBe(1);

    const secondWebhookResponse = await sendStripeWebhook(request, payload, header);
    expect(secondWebhookResponse.status()).toBe(200);
    await new Promise((resolve) => setTimeout(resolve, 10000));
    const paymentAfter = await getOrderPayment(request, adminHeaders, order.id);
    expect(paymentAfter.captures).toHaveLength(1);
    expect(paymentAfter.captures[0].amount).toBe(cart.total);
    expect(paymentAfter.captures[0].created_by).toBeNull();
    expect(paymentAfter.captured_at).not.toBeNull();
});