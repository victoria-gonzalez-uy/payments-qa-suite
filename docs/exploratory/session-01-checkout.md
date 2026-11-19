# Exploratory Session 01 · Storefront Checkout

| Field | Value |
|---|---|
| Session ID | ES-01 |
| Date | 2026-11-13 |
| Tester | Victoria Gonzalez |
| Timebox | 60–90 min |
| Actual duration | 90 min |
| Related risks | 1, 2, 3, 4, 5, 6, 7, 8 |
| Related test cases | CAR-01, CAR-02, CAR-03, PAG-01, PAG-05, TDS-01, TDS-02, TDS-03 |
| Evidence | Screenshots in [`img/`](img/) |

## 1. Charter

Explore the storefront checkout flow, from cart to order confirmation, with varied carts (one and several products, changed quantities, removed items), Stripe test cards (approved, declined and 3D Secure, completed and cancelled), the Stripe dashboard and the Medusa admin, to discover whether the amounts and payment statuses shown to the customer match what Stripe and Medusa record, and what each payment outcome leaves behind.

## 2. Environment

| Item | Value |
|---|---|
| Medusa | `@medusajs/medusa` 2.22.2 (local, dtc-starter) |
| Storefront | Next.js, `localhost:8000` |
| Admin | `localhost:9000/app` |
| Region | Europe, EUR, tax inclusive: false ([es01-00-region.png](img/es01-00-region.png)) |
| Payment providers | Stripe (`pp_stripe_stripe`), System (default, not used) |
| Stripe | Test mode (secret and publishable keys verified as test keys) |
| Taxes and discounts | None applied |
| Shipping option | Standard shipping, 10.00 EUR |
| Customer data | Fictitious test data only |

## 3. Test log

Amounts in EUR. All unit prices are 10.00. Card numbers are Stripe test cards. Expected outcomes: each test card's result follows [Stripe testing](https://docs.stripe.com/testing); payments are authorized only, not captured, because Medusa creates them with manual capture. Store times are UTC-3; Stripe times are UTC.

### 3.1 Cart

Executed in a new cart (private browser window), without a shipping method selected (shipping 0.00, taxes 0.00).

| ID | Action | Lines after the action (qty × 10.00 = line total) | Expected total | Observed total | Result | Evidence |
|---|---|---|---|---|---|---|
| ES01-01 | Build the cart with four lines | T-Shirt S/White 4 = 40.00; T-Shirt L/Black 3 = 30.00; Sweatshirt XL 2 = 20.00; Shorts M 3 = 30.00 | 120.00 | Subtotal 120.00; total 120.00 | Pass | [es01-01-cart.png](img/es01-01-cart.png) |
| ES01-02 | T-Shirt S/White quantity 4 → 2 (−2) | T-Shirt S/White 2 = 20.00; other lines unchanged | 100.00 | Subtotal 100.00; total 100.00 | Pass | [es01-02-cart.png](img/es01-02-cart.png) |
| ES01-03 | Remove Sweatshirt XL (−2 units) | T-Shirt S/White 2 = 20.00; T-Shirt L/Black 3 = 30.00; Shorts M 3 = 30.00 | 80.00 | Subtotal 80.00; total 80.00 | Pass | [es01-03-cart.png](img/es01-03-cart.png) |
| ES01-04 | Reload the page | Unchanged | 80.00 | Subtotal 80.00; total 80.00 | Pass | [es01-04-cart.png](img/es01-04-cart.png) |
| ES01-05 | Add 1 Shorts M from the product page (variant already in cart) | Shorts M 3 → 4 = 40.00, same line, no new line created | 90.00 | Subtotal 90.00; total 90.00 | Pass | [es01-05-cart.png](img/es01-05-cart.png) |
| ES01-06 | Shorts M quantity 4 → 5 (+1) from the cart | Shorts M 5 = 50.00 | 100.00 | Subtotal 100.00; total 100.00 | Pass | [es01-06-cart.png](img/es01-06-cart.png) |
| ES01-07 | Check the quantity selector limits | — | Invalid quantities not accepted | Selector offers 1–10 only; manual entry is not possible | Info (see TI-01) | [es01-07-qty.png](img/es01-07-qty.png) |

### 3.2 Payments

Cart A is the 3.1 cart, taken to checkout. Carts B and C were each built in a new private window; ES01-09 to 11 reuse cart B on purpose, to observe retries. Standard shipping (10.00) was selected at checkout in every scenario.

Carts at checkout, before payment:

| Cart | Lines (qty × 10.00 = line total) | Subtotal | Shipping | Total | Evidence |
|---|---|---|---|---|---|
| A | T-Shirt S/White 2 = 20.00; T-Shirt L/Black 3 = 30.00; Shorts M 5 = 50.00 | 100.00 | 10.00 | 110.00 | [es01-08-checkout.png](img/es01-08-checkout.png) |
| B | Shorts M 3 = 30.00; Sweatshirt S 2 = 20.00; Sweatshirt L 1 = 10.00; T-Shirt M/White 4 = 40.00; Sweatpants L 3 = 30.00 | 130.00 | 10.00 | 140.00 | [es01-09-checkout.png](img/es01-09-checkout.png) |
| C | Sweatshirt XL 3 = 30.00; Shorts S 2 = 20.00; Shorts M 4 = 40.00 | 90.00 | 10.00 | 100.00 | [es01-12-checkout.png](img/es01-12-checkout.png) |

| ID | Scenario | Card | Cart | Expected | Store | Medusa | Stripe | Result | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| ES01-08 | Approved payment | 4242 4242 4242 4242 | A, 110.00 | Order created; payment authorized, not captured | Order confirmation; cart cleared | Order #7, 110.00, Authorized, Not fulfilled | `pi_3UbOrW08We4uYDrC12zyxYbJ`, 110.00, Uncaptured | Pass | [confirmation a](img/es01-08-confirmation-a.png), [confirmation b](img/es01-08-confirmation-b.png), [admin a](img/es01-08-admin-a.png), [admin b](img/es01-08-admin-b.png), [Stripe](img/es01-08-stripe.png) |
| ES01-09 | Declined payment | 4000 0000 0000 0002 | B, 140.00 | Decline message; no order; payment failed | "Tu tarjeta ha sido rechazada." (Q-01); cart kept | No order created | `pi_3UbPYt08We4uYDrC0MrrRozU`, 140.00, Failed | Pass | [error](img/es01-09-error.png), [Stripe](img/es01-09-stripe.png) |
| ES01-10 | 3DS failed, retry with cart B | 4000 0027 6000 3184 | B, 140.00 | Error message; no order; payment failed | "We couldn't process your payment. Please try again or use a different payment method." (Q-02); cart kept | No order created | Same payment intent as ES01-09, 140.00, Failed | Pass | [error](img/es01-10-error.png), [Stripe](img/es01-10-stripe.png) |
| ES01-11 | 3DS completed, retry with cart B | 4000 0027 6000 3184 | B, 140.00 | Order created; payment authorized, not captured | Order confirmation; cart cleared | Order #8, 140.00, Authorized, Not fulfilled | Same payment intent as ES01-09, 140.00, Uncaptured | Pass | [confirmation a](img/es01-11-confirmation-a.png), [confirmation b](img/es01-11-confirmation-b.png), [admin a](img/es01-11-admin-a.png), [admin b](img/es01-11-admin-b.png), [Stripe](img/es01-11-stripe.png), [events](img/es01-11-stripe-events.png) |
| ES01-12 | 3DS cancelled (challenge closed) | 4000 0027 6000 3184 | C, 100.00 | Error message; no order; payment not completed | "We couldn't process your payment. Please try again or use a different payment method." (Q-02); cart kept | No order created | `pi_3UbQ7Z08We4uYDrC1ojPds44`, 100.00, Incomplete | Pass | [error](img/es01-12-error.png), [Stripe](img/es01-12-stripe.png), [events](img/es01-12-stripe-events.png) |

Order IDs: #7 = `order_01M7B1DW9SVHR5Z4XDN4CTNDBR`, #8 = `order_01M7B4YPBWH6HSB2Q1N1YRQMSD`.

Stripe's amount equals the checkout total in all three carts. Medusa's order total also matches for the two carts that produced an order (#7, #8).

### 3.3 Payment intent lifecycle

Cart B, `pi_3UbPYt08We4uYDrC0MrrRozU`, from the Stripe request log ([es01-13-stripe-log.png](img/es01-13-stripe-log.png)) and the payment's event list ([es01-11-stripe-events.png](img/es01-11-stripe-events.png)). Times are UTC. Entries are quoted as shown in the Stripe dashboard (Spanish locale); `{id}` stands for the payment intent ID above.

| Time | Source | Entry (as shown) | Meaning |
|---|---|---|---|
| 18:51:00 | Request | `POST /v1/payment_intents` · 200 | Payment intent created |
| 18:51:00 | Event | "Se creó un nuevo pago {id} por EUR 140.00." | Payment intent created, 140.00 |
| 18:51:23 | Request | `POST /v1/payment_intents/{id}/confirm` · 402 | Confirmation rejected: card declined (ES01-09) |
| 18:51:23 | Event | "Falló el pago de ch_3UbPYt08We4uYDrC0dgdkVoj por EUR 140.00." | Charge attempt failed |
| 18:51:23 | Event | "Error al intentar efectuar el pago {id} por EUR 140.00." | Payment intent records the failure |
| 18:57:48 | Request | `POST /v1/payment_intents/{id}/confirm` · 200 | Confirmation accepted (ES01-10) |
| 18:57:48 | Event | "El {id} de pago de EUR 140.00 requiere que el cliente realice el pedido para completar el pago" | 3DS challenge required |
| 18:57:52 | Event | "Error al intentar efectuar el pago {id} por EUR 140.00." | 3DS challenge failed |
| 19:07:49 | Request | `POST /v1/payment_intents/{id}/confirm` · 200 | Confirmation accepted (ES01-11) |
| 19:07:49 | Event | "El {id} de pago de EUR 140.00 requiere que el cliente realice el pedido para completar el pago" | 3DS challenge required |
| 19:08:05 | Event | "Se creó un pago no capturado de EUR 140.00 para ch_3UbPYt08We4uYDrC0NSGLyHM." | 3DS completed; charge authorized, not captured |
| 19:08:05 | Event | "Se actualizó amount_capturable para el pago {id}." | 140.00 now available to capture |

The 200 response at 19:07:49 returns status `requires_action`: a 200 confirms the request was accepted, not that the payment succeeded. The challenge outcome is recorded in the events ([Stripe 3D Secure](https://docs.stripe.com/payments/3d-secure)).

Medusa reused the same payment intent for the three attempts with cart B. They produced one payment intent, one uncaptured charge and one order; no duplicate charge was observed (risk 4).

Cart C (ES01-12, 3DS cancelled), `pi_3UbQ7Z08We4uYDrC1ojPds44`, from the payment's event list ([es01-12-stripe-events.png](img/es01-12-stripe-events.png)). Times are UTC; `{id}` stands for this payment intent ID.

| Time | Entry (as shown) | Meaning |
|---|---|---|
| 19:26:49 | "Se creó un nuevo pago {id} por EUR 100.00." | Payment intent created, 100.00 |
| 19:27:03 | "El {id} de pago de EUR 100.00 requiere que el cliente realice el pedido para completar el pago" | 3DS challenge required |
| 19:27:08 | "Error al intentar efectuar el pago {id} por EUR 100.00." | 3DS challenge cancelled |

Final status Incomplete, unlike the failed 3DS in ES01-10, which left the payment intent as Failed.

## 4. Bugs

None found.

## 5. Questions and observations

| ID | Observation | Related risk |
|---|---|---|
| Q-01 | The decline message ("Tu tarjeta ha sido rechazada.") is in Spanish, while the rest of the storefront, including the 3DS error message, is in English. It probably comes from Stripe, localized by browser language (not verified). | 6 |
| Q-02 | A failed and a cancelled 3DS challenge show the same generic message, which does not tell the customer what happened. | 6 |

## 6. Test ideas

| ID | Idea | Layer | Related risk |
|---|---|---|---|
| TI-01 | Send quantity 0 and 11 for a cart line directly to the API, bypassing the UI selector, and verify the backend rejects them. | API | 1 |
| TI-02 | Retry a payment with the same cart and verify the same payment intent is reused and no second charge exists. | API | 4 |
| TI-03 | Fail 3DS, then complete it with the same cart, and verify exactly one order and one authorized payment exist. | UI + API | 4, 7, 8 |
| TI-04 | In reconciliation, classify failed and incomplete payment intents with no order as expected, not as missing orders. | SQL | 21 |

## 7. Risk probability (initial estimate)

| # | Risk | Probability | Rationale |
|---|---|---|---|
| 1 | Cart total incorrect | Low | Calculation within Medusa only; all six calculations matched the expected values (ES01-01 to 06). |
| 2 | Amount sent to Stripe differs from store total | Medium | Depends on the Medusa–Stripe integration; amounts matched in all three carts (ES01-08, 11, 12). |
| 3 | Approved payment not reflected in Medusa | Medium | Depends on the integration; status and amount matched (ES01-08). |
| 5 | Decline recorded as approved | Medium | Depends on the integration; the declined payment in ES01-09 created no order. |
| 6 | Decline not clearly communicated | High | Observed in Q-01 and Q-02. |
| 7 | Successful 3DS not reflected in Medusa | Medium | Depends on the integration and the 3DS challenge; matched (ES01-11). |
| 8 | Failed or cancelled 3DS treated as authorized | Medium | Depends on the integration and the 3DS challenge; the failed (ES01-10) and cancelled (ES01-12) 3DS attempts created no order. |

Each scenario was executed once, so Medium reflects integration dependency, not observed failures. Risks 4 and 9–22 will be estimated in session 2 and during API testing.

## 8. Coverage and follow-up

- Covered: cart calculations (ES01-01 to 07), approved payment, declined payment, 3DS failed, 3DS completed, 3DS cancelled, retry with the same cart.
- Not covered: captures and refunds (planned for session 2); single-line cart.
- A cancelled 3DS leaves the payment intent as Incomplete in Stripe, while a failed 3DS leaves it as Failed; reconciliation must handle both as expected states with no order (TI-04).
