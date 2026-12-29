import { APIRequestContext, expect } from '@playwright/test';

export const backendUrl = process.env.MEDUSA_BACKEND_URL;
export const storeHeaders = { 'x-publishable-api-key': process.env.MEDUSA_PUBLISHABLE_KEY! };

export async function createCart(request: APIRequestContext): Promise<string> {
    const regionsResponse = await request.get(`${backendUrl}/store/regions`, { headers: storeHeaders });
    const regionsBody = await regionsResponse.json();
    const regionId = regionsBody.regions[0].id;
    const cartResponse = await request.post(`${backendUrl}/store/carts`, { headers: storeHeaders, data: { region_id: regionId } });
    expect(cartResponse.status()).toBe(200);
    const cartBody = await cartResponse.json();
    return cartBody.cart.id;
}