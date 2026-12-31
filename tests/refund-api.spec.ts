import { test, expect } from '@playwright/test';
import { createCapturedOrder } from './support/checkout';
import { refundPayment, getOrderPaymentStatus, getOrderPayment } from './support/admin-api';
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

test('REE-04 two partial refunds add up correctly', async ({ request }) => {
    const { session, order, adminHeaders, payment } = await createCapturedOrder(request);
    const firstRefundResponse = await refundPayment(request, adminHeaders, payment.id, 10);
    expect(firstRefundResponse.status()).toBe(200);
    const secondRefundResponse = await refundPayment(request, adminHeaders, payment.id, 5);
    expect(secondRefundResponse.status()).toBe(200);
    const secondRefundBody = await secondRefundResponse.json();
    const refunds = secondRefundBody.payment.refunds;
    expect(refunds).toHaveLength(2);
    expect(refunds[0].amount + refunds[1].amount).toBe(15);

    const paymentIntent = await getPaymentIntent(request, session.data.id);
    const charge = await getCharge(request, paymentIntent.latest_charge);
    expect(charge.amount_refunded).toBe(1500);
    expect(charge.amount - charge.amount_refunded).toBe(1500);

    const paymentStatus = await getOrderPaymentStatus(request, adminHeaders, order.id);
    expect(paymentStatus).toBe('partially_refunded');
});

test('REE-06 refund above the remaining balance is rejected', async ({ request }) => {
    const { session, order, adminHeaders, payment } = await createCapturedOrder(request);
    const firstRefundResponse = await refundPayment(request, adminHeaders, payment.id, 10);
    expect(firstRefundResponse.status()).toBe(200);
    const secondRefundResponse = await refundPayment(request, adminHeaders, payment.id, 10);
    expect(secondRefundResponse.status()).toBe(200);
    const overRefundResponse = await refundPayment(request, adminHeaders, payment.id, 11);
    expect(overRefundResponse.status()).toBe(400);
    const overRefundBody = await overRefundResponse.json();
    expect(overRefundBody.type).toBe('invalid_data');
    expect(overRefundBody.message).toContain('not allowed to refund more');

    const paymentIntent = await getPaymentIntent(request, session.data.id);
    const charge = await getCharge(request, paymentIntent.latest_charge);
    expect(charge.amount_refunded).toBe(2000);

    const paymentStatus = await getOrderPaymentStatus(request, adminHeaders, order.id);
    expect(paymentStatus).toBe('partially_refunded');

    const paymentAfter = await getOrderPayment(request, adminHeaders, order.id);
    expect(paymentAfter.refunds).toHaveLength(2);
});

test('REE-08 refunding a fully refunded payment is rejected', async ({ request }) => {
    const { session, order, adminHeaders, payment } = await createCapturedOrder(request);
    const fullRefundResponse = await refundPayment(request, adminHeaders, payment.id, payment.amount);
    expect(fullRefundResponse.status()).toBe(200);
    const extraRefundResponse = await refundPayment(request, adminHeaders, payment.id, 1);
    expect(extraRefundResponse.status()).toBe(400);
    const extraRefundBody = await extraRefundResponse.json();
    expect(extraRefundBody.type).toBe('invalid_data');

    const paymentIntent = await getPaymentIntent(request, session.data.id);
    const charge = await getCharge(request, paymentIntent.latest_charge);
    expect(charge.amount_refunded).toBe(3000);
    expect(charge.refunded).toBe(true);

    const paymentStatus = await getOrderPaymentStatus(request, adminHeaders, order.id);
    expect(paymentStatus).toBe('refunded');

    const paymentAfter = await getOrderPayment(request, adminHeaders, order.id);
    expect(paymentAfter.refunds).toHaveLength(1);
});