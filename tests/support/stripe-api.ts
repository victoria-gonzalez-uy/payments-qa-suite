import { APIRequestContext, expect } from '@playwright/test';

const stripeHeaders = { Authorization: `Bearer ${process.env.STRIPE_API_KEY}` };

export async function getPaymentIntent(request: APIRequestContext, paymentIntentId: string) {
    const paymentIntentResponse = await request.get(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}`,
        { headers: stripeHeaders });
    expect(paymentIntentResponse.status()).toBe(200);
    const paymentIntentBody = await paymentIntentResponse.json();
    return paymentIntentBody;
}

export async function confirmPaymentIntent(request: APIRequestContext, paymentIntentId: string, paymentMethod: string) {
    const confirmResponse = await request.post(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}/confirm`,
        { headers: stripeHeaders, form: { payment_method: paymentMethod, return_url: 'https://example.com' } });
    return confirmResponse;
}

export async function getCharge(request: APIRequestContext, chargeId: string) {
    const chargeResponse = await request.get(`https://api.stripe.com/v1/charges/${chargeId}`,
        { headers: stripeHeaders });
    expect(chargeResponse.status()).toBe(200);
    const chargeBody = await chargeResponse.json();
    return chargeBody;
}

export async function capturePaymentIntent(request: APIRequestContext, paymentIntentId: string) {
    const captureResponse = await request.post(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}/capture`,
        { headers: stripeHeaders });
    expect(captureResponse.status()).toBe(200);
    const captureBody = await captureResponse.json();
    return captureBody;
}