import { test, expect } from '@playwright/test';
import { createCart, getFirstVariantId, addLineItem, startStripeSession } from './support/store-api';
import { getPaymentIntent } from './support/stripe-api';

test('CAR-01 cart item subtotal matches unit price times quantity', async ({ request }) => { 
    const cartId = await createCart(request);
    const variantId = await getFirstVariantId(request);
    const cart = await addLineItem(request, cartId, variantId, 2);
    expect(cart.item_subtotal).toBe(cart.items[0].unit_price * 2);
 });

 test('CAR-04 Stripe session amount matches cart total', async ({ request }) => { 
    const cartId = await createCart(request);
    const variantId = await getFirstVariantId(request);
    const cart = await addLineItem(request, cartId, variantId, 2);
    const session = await startStripeSession(request, cartId);
    expect(session.amount).toBe(cart.total);
    const paymentIntent = await getPaymentIntent(request, session.data.id);
    expect(paymentIntent.amount).toBe(Math.round(cart.total * 100));
    expect(paymentIntent.currency).toBe(cart.currency_code);
  });