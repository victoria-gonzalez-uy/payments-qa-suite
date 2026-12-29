import { test, expect } from '@playwright/test';
import { createCart, getFirstVariantId, addLineItem } from './support/store-api';

test('CAR-01 cart item subtotal matches unit price times quantity', async ({ request }) => { 
    const cartId = await createCart(request);
    const variantId = await getFirstVariantId(request);
    const cart = await addLineItem(request, cartId, variantId, 2);
    expect(cart.item_subtotal).toBe(cart.items[0].unit_price * 2);
 });