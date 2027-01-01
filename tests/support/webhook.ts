import { APIRequestContext } from '@playwright/test';
import { createHmac } from 'node:crypto';
import { backendUrl } from './store-api';

export function buildSignedWebhook(event: object) {
    const payload = JSON.stringify(event);
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createHmac('sha256', process.env.STRIPE_WEBHOOK_SECRET!)
        .update(`${timestamp}.${payload}`)
        .digest('hex');
    return { payload, header: `t=${timestamp},v1=${signature}` };
}

export async function sendStripeWebhook(request: APIRequestContext, payload: string, header: string) {
    const webhookResponse = await request.post(`${backendUrl}/hooks/payment/stripe_stripe`,
        { headers: { 'stripe-signature': header, 'content-type': 'application/json' }, data: payload });
    return webhookResponse;
}