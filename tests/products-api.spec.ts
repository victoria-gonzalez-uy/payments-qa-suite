import { test, expect } from '@playwright/test';

test('store API lists products', async ({ request }) => {
    const response = await request.get(`${process.env.MEDUSA_BACKEND_URL}/store/products`, 
        { headers: { 'x-publishable-api-key': process.env.MEDUSA_PUBLISHABLE_KEY! },
        });

         expect(response.status()).toBe(200);

        const body = await response.json();   
        expect(body.products.length).toBeGreaterThan(0);

    });



    