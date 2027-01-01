import { APIRequestContext, expect } from '@playwright/test';
import { backendUrl } from './store-api';

export async function getAdminHeaders(request: APIRequestContext) {
    const loginResponse = await request.post(`${backendUrl}/auth/user/emailpass`,
        { data: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
    expect(loginResponse.status()).toBe(200);
    const loginBody = await loginResponse.json();
    return { Authorization: `Bearer ${loginBody.token}` };
}

export async function getOrderPayment(request: APIRequestContext, adminHeaders: { Authorization: string }, orderId: string) {
    const orderResponse = await request.get(`${backendUrl}/admin/orders/${orderId}?fields=*payment_collections.payments`,
        { headers: adminHeaders });
    expect(orderResponse.status()).toBe(200);
    const orderBody = await orderResponse.json();
    return orderBody.order.payment_collections[0].payments[0];
}

export async function capturePayment(request: APIRequestContext, adminHeaders: { Authorization: string }, paymentId: string, amount: number) {
    const captureResponse = await request.post(`${backendUrl}/admin/payments/${paymentId}/capture`,
        { headers: adminHeaders, data: { amount } });
    return captureResponse;
}

export async function refundPayment(request: APIRequestContext, adminHeaders: { Authorization: string }, paymentId: string, amount: number) {
    const refundResponse = await request.post(`${backendUrl}/admin/payments/${paymentId}/refund`,
        { headers: adminHeaders, data: { amount } });
    return refundResponse;
}

export async function getOrderPaymentStatus(request: APIRequestContext, adminHeaders: { Authorization: string }, orderId: string) {
    const orderResponse = await request.get(`${backendUrl}/admin/orders/${orderId}?fields=payment_status`,
        { headers: adminHeaders });
    expect(orderResponse.status()).toBe(200);
    const orderBody = await orderResponse.json();
    return orderBody.order.payment_status;
}