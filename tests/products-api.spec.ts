import { test, expect } from '@playwright/test';
import { backendUrl, storeHeaders } from './support/store-api';

test('store API lists products', async ({ request }) => {
    const productsResponse = await request.get(`${backendUrl}/store/products`, 
        { headers: storeHeaders });
    expect(productsResponse.status()).toBe(200);
    const productsBody = await productsResponse.json();   
    expect(productsBody.products.length).toBeGreaterThan(0);
});
    



    