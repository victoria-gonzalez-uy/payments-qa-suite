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

export async function getFirstVariantId(request: APIRequestContext): Promise<string> {
     const productsResponse = await request.get(`${backendUrl}/store/products`, 
        { headers: storeHeaders });
    expect(productsResponse.status()).toBe(200);
    const productsBody = await productsResponse.json();   
    expect(productsBody.products.length).toBeGreaterThan(0);
    return productsBody.products[0].variants[0].id;
}

export async function addLineItem(request: APIRequestContext, cartId: string, variantId: string, quantity: number) {
    const itemResponse = await request.post(`${backendUrl}/store/carts/${cartId}/line-items`, 
        { headers: storeHeaders, data: { variant_id: variantId, quantity } });
    expect(itemResponse.status()).toBe(200);
    const itemBody = await itemResponse.json();
    return itemBody.cart;
}

export async function startStripeSession(request: APIRequestContext, cartId: string) {
    const collectionResponse = await request.post(`${backendUrl}/store/payment-collections`, 
        { headers: storeHeaders, data: { cart_id: cartId } });
    expect(collectionResponse.status()).toBe(200);
    const collectionBody = await collectionResponse.json();
    const collectionId = collectionBody.payment_collection.id;

    const sessionResponse = await request.post(`${backendUrl}/store/payment-collections/${collectionId}/payment-sessions`, 
        { headers: storeHeaders, data: { provider_id: 'pp_stripe_stripe' }});
    expect(sessionResponse.status()).toBe(200);
    const sessionBody = await sessionResponse.json();
    return sessionBody.payment_collection.payment_sessions[0];
}