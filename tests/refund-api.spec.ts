import { test, expect } from '@playwright/test';
import { createCapturedOrder } from './support/checkout';
import { refundPayment, getOrderPaymentStatus } from './support/admin-api';
import { getPaymentIntent, getCharge } from './support/stripe-api';

test('REE-02 partial refund is recorded in Medusa and Stripe', async ({ request }) => {
    const { session, order, adminHeaders, payment } = await createCapturedOrder(request);
    const refundResponse = await refundPayment(request, adminHeaders, payment.id, 10);
    expect(refundResponse.status()).toBe(200);
    const refundBody = await refundResponse.json();
    expect(refundBody.payment.refunds).toHaveLength(1);
    expect(refundBody.payment.refunds[0].amount).toBe(10);

    const paymentIntent = await getPaymentIntent(request, session.data.id);
    const charge = await getCharge(request, paymentIntent.latest_charge);
    expect(charge.amount_refunded).toBe(1000);
    expect(charge.refunded).toBe(false);
    expect(charge.amount - charge.amount_refunded).toBe(2000);

    const paymentStatus = await getOrderPaymentStatus(request, adminHeaders, order.id);
    expect(paymentStatus).toBe('partially_refunded');
});