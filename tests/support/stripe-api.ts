import { APIRequestContext, expect } from '@playwright/test';

const stripeHeaders = { Authorization: `Bearer ${process.env.STRIPE_API_KEY}` };

export async function getPaymentIntent(request: APIRequestContext, paymentIntentId: string) {
    const paymentIntentResponse = await request.get(`https://api.stripe.com/v1/payment_intents/${paymentIntentId}`, 
        { headers: stripeHeaders });
    expect(paymentIntentResponse.status()).toBe(200);
    const paymentIntentBody = await paymentIntentResponse.json();
    return await paymentIntentResponse.json();
}