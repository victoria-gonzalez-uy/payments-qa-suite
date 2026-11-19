# Test Strategy · payments-qa-suite

## 1. Objective

Verify that the integration between Medusa and Stripe in test mode correctly handles payments, captures and refunds, and that the amounts and statuses recorded are consistent across both systems.

## 2. Scope

### In scope

- Cart and total calculation.
- Approved and declined payments, and 3D Secure (3DS) authentication.
- Captures and refunds (full and partial), from the admin and through the API.
- Reconciliation of amounts and statuses between Medusa and Stripe.

### Out of scope

- Charges with real money.
- Other payment providers.
- Load testing.
- Security audit.

## 3. Product risks

The probability of every risk will be estimated after the first exploratory session. Risks are grouped by area, not ordered by priority.

### Impact scale

- **High:** someone loses money, or an order is delivered without being paid for.
- **Medium:** incorrect records, or manual correction needed.
- **Low:** inconvenience or confusion without the consequences above.

Rules used to define the risks:

- Impact considers the direct consequence, not chained consequences.
- Risks are split when they have different causes or need different tests.
- Dependencies set preconditions and execution order, not priority. If a precondition fails and prevents running another case, that case is blocked.
- Layers: **UI** covers interaction and presentation in the storefront or admin; **API** covers logic, amounts and statuses; **SQL** covers persistence and reconciliation. SQL is not a layer of the test pyramid.
- An authorization holds the money; a capture charges it.

| # | Area | Risk | Impact | Layer |
|---|---|---|---|---|
| 1 | Cart and total | The cart total does not match the sum of items and applicable rules; the customer pays an incorrect amount. | High | API + UI |
| 2 | Cart and total | The amount sent to Stripe does not match the total shown in the store; an amount different from what the customer saw is authorized or charged. | High | API + UI |
| 3 | Approved payments | A payment authorized or captured in Stripe is not correctly reflected in Medusa; the customer's money is held or charged and the order is not processed. | High | API + UI |
| 4 | Approved payments | More than one charge is created for the same order; the customer overpays. | High | API |
| 5 | Declined payments | A Stripe decline is recorded in Medusa as approved; an unpaid order is delivered. | High | API + UI |
| 6 | Declined payments | A decline is not clearly communicated to the customer; they retry or abandon the purchase without knowing what happened. | Low | UI |
| 7 | 3D Secure | After a successful 3DS, Stripe authorizes or captures the payment, but Medusa does not reflect that result; the customer's money is held or charged and the order is not processed. | High | API + UI |
| 8 | 3D Secure | If the customer fails or cancels 3DS, Medusa treats the payment as authorized and allows the order to be delivered without a valid authorization. | High | API + UI |
| 9 | Captures | An amount different from the authorized one is captured; the customer is charged differently than expected. | High | API |
| 10 | Captures | A successful capture in Stripe does not update the status in Medusa; records become inconsistent. | Medium | API + UI (admin) |
| 11 | Captures | The system accepts capturing a payment without a valid authorization and records it as charged, although no capture happened; records are incorrect. | Medium | API |
| 12 | Captures | The system records a second capture of an already captured payment, although no second capture exists in Stripe; records are duplicated. | Medium | API |
| 13 | Refunds | A full or partial refund is recorded in Medusa but not completed in Stripe; the customer does not get the money back although the store says so. | High | API + UI (admin) |
| 14 | Refunds | A successful refund in Stripe is not reflected in Medusa; the store believes it still owes money or does not update the order. Related risk: may lead to 18. | Medium | API + UI (admin) |
| 15 | Refunds | A partial refund returns an amount different from the one requested; the customer receives too much or too little. | High | API |
| 16 | Refunds | After a partial refund, the payment is not marked as partially refunded; the status does not reflect what happened and confuses whoever reviews it. | Medium | API + UI (admin) |
| 17 | Refunds | Refunding more than the captured amount is allowed; too much money is returned. | High | API + UI (admin) |
| 18 | Refunds | Refunding a fully refunded payment again is allowed; too much money is returned. | High | API + UI (admin) |
| 19 | Synchronization | A Stripe event (webhook) is lost or arrives late; Medusa keeps an outdated status. | Medium | API + SQL |
| 20 | Synchronization | A Stripe event is processed twice; Medusa records the same change twice. | Medium | API + SQL |
| 21 | Reconciliation | A Medusa payment is not linked to its Stripe payment, or is linked to the wrong one; that transaction cannot be reconciled. Precondition for risk 22. | Medium | API + SQL |
| 22 | Reconciliation | Amounts or statuses of the same payment do not match between Medusa and Stripe; decisions are made with incorrect data. | Medium | API + SQL |

## 4. Test environment and data

- Tests run locally with Docker Compose and later on GitHub Actions, using Stripe in test mode only.
- Fictitious customers, and products with known prices, currency, stock and calculation rules.
- Test payment methods cover approval, decline, and successful, failed or cancelled 3DS.
- Each test prepares its own operations and prior states as needed: payments pending capture, declined, captured, and fully or partially refunded.
- For webhooks, the event linked to each payment is identified, and that same event is prepared to be delivered late or delivered twice.
- For reconciliation, the identifiers linking Medusa and Stripe are kept, along with currency, authorized, captured and refunded amounts, and expected statuses.
- Tests are independent: none depends on operational data left by another.

## 5. Exit criteria

1. All 22 risks have associated test cases, and all planned cases have been executed, with results and evidence recorded.
2. All cases linked to high- or medium-impact risks have passed, with none pending or blocked.
3. No high- or medium-impact defects remain open. Low-impact defects are accepted only with their consequence and rationale documented.

## 6. Test cases

Version 1: initial design, approved on 2026-11-07. No case has been executed yet. Technical details of preparation and support will be confirmed during exploration.

Amounts are in minor currency units (4050 = 40.50). Base fixture: product A = 1000, product B = 1550, shipping = 500; cart A×2 + B×1 = 4050.

| ID | Risk | Preparation | Action and check | Layer | Type |
|---|---|---|---|---|---|
| CAR-01 | 1 | Products A = 1000 and B = 1550; shipping = 500 | Add A×2 and B×1. Check subtotal 3550 and total 4050. | API | Automated |
| CAR-02 | 1 | Cart of 4050 | Reduce A to one unit, then remove B. Check totals 3050 and 1500. | API | Automated |
| CAR-03 | 1, 2 | Cart of 4050 in the store | Open checkout. The displayed total matches the one calculated by the API. | UI + API | Automated |
| CAR-04 | 2 | Cart with a Stripe session started | Read the linked payment: amount 4050 and currency match the cart. | API | Automated |
| CAR-05 | 2 | Session started for 4050 | Add another A and pay. 5050 is authorized and the order records that amount. | API | Automated |
| PAG-01 | 3 | Cart and approved card | Buy from the store. There is a confirmation, an order and an authorization of 4050 in both systems. | UI + API | Automated |
| PAG-02 | 3 | Cart and approved method | Confirm the payment and complete the cart through the API. Order and authorization are correctly linked, not captured yet. | API | Automated |
| PAG-03 | 4 | Order captured for 4050 and original request saved | Resend the original request. No new order or charge appears; the captured total stays at 4050. | API | Automated |
| PAG-04 | 4 | Cart with an authorized payment | Complete it twice in parallel and capture the order. One order, total charged 4050 and no additional authorization holding funds. | API | Automated |
| PAG-05 | 3, 4 | Cart; one declined method and one approved | Decline, retry and capture. One order and total charged 4050; failed attempts are not mistaken for charges. | API | Automated |
| REC-01 | 5 | Cart and generic decline method | Try to pay and complete. No order and no authorized or captured payment. | API | Automated |
| REC-02 | 6 | Cart and declined card | Pay in the store. The decline is reported, no confirmation appears and the cart is kept for a retry. | UI | Automated |
| TDS-01 | 7 | Cart and card requiring 3DS | Complete the challenge. There is an order and an authorization of 4050 in both systems. | UI + API | Automated* |
| TDS-02 | 8 | Cart and 3DS challenge | Choose authentication failure. No order and no valid authorization; the error is reported. | UI + API | Automated* |
| TDS-03 | 8 | Cart and 3DS challenge | Cancel the challenge. No order and no valid authorization; a retry is possible. | UI + API | Automated* |
| TDS-04 | 8 | Payment pending authentication | Try to complete the cart through the API without authenticating. It is rejected and no order is created. | API | Automated |
| TDS-05 | 5, 8 | Card that authenticates and then declines the payment | Complete the challenge. The decline is reported; no order and no valid authorization. | UI + API | Automated* |
| CAP-01 | 10 | Payment authorized for 4050; test admin user | Capture from the admin. Screen, Medusa and Stripe show a capture of 4050. | UI + API | Automated |
| CAP-02 | 9, 10 | Payment authorized for 4050 | Capture the full amount through the API. Both systems record 4050 captured. | API | Automated |
| CAP-03 | 9 | Payment authorized for 4050 | Request a partial capture of 2500. If supported, both systems record 2500; a difference between the requested and the charged amount is never accepted. Support is checked during exploration. | API | Automated |
| CAP-04 | 9 | Payment authorized for 4050 | Request a capture of 4051. It is rejected with no capture or charge. | API | Automated |
| CAP-05 | 11 | Authorization cancelled in Stripe | Try to capture from Medusa. No successful capture is recorded and Stripe does not charge. | API | Automated |
| CAP-06 | 11 | Declined payment attempt | Check that no capturable payment remains, and try the capture wherever a valid entity exists to request it. No capture is accepted or recorded. Exact preparation is confirmed during exploration. | API | Automated |
| CAP-07 | 12 | Payment captured for 4050 | Repeat the capture. It may return the original result or reject it; it does not duplicate records or money. | API | Automated |
| CAP-08 | 12 | Payment authorized for 4050 | Request two full captures in parallel. The captured total stays at 4050 in both systems. | API | Automated |
| CAP-09 | 10 | Authorized payment; webhook delivery active | Capture directly in Stripe. Medusa reflects the capture within the defined time limit. | API | Automated |
| REE-01 | 13, 14 | Payment captured for 4050 | Refund the full amount from the admin. Screen and both systems show 4050 refunded. | UI + API | Automated |
| REE-02 | 15, 16 | Payment captured for 4050 | Refund 1500 through the API. Both systems record 1500, a partial status and a refundable balance of 2550. | API | Automated |
| REE-03 | 15, 16 | Payment captured for 4050 | Refund 1500 from the admin. Screen and both systems correctly show the partial refund. | UI + API | Automated |
| REE-04 | 15 | Payment captured for 4050 | Refund 1500 and then 1000. Two refunds, total 2500 and balance 1550. | API | Automated |
| REE-05 | 17 | Captured 4050; already refunded 2500 | Request the remaining 1550. It is accepted and the total refunded is 4050. | API | Automated |
| REE-06 | 17 | Captured 4050; already refunded 2500 | Request 1551 through the API. It is rejected with no refund or new record; balance 1550. | API | Automated |
| REE-07 | 17 | Captured 4050; already refunded 2500 | Try to refund 1551 from the admin. The operation is prevented and the balance does not change. | UI + API | Automated |
| REE-08 | 18 | Fully refunded payment | Request another refund through the API. It is rejected with no extra money returned or recorded. | API | Automated |
| REE-09 | 18 | Payment captured for 4050 | Request two full refunds in parallel. The total refunded and recorded stays at 4050. | API | Automated |
| REE-10 | 13 | Payment with a method that simulates a later refund failure | Refund and observe the failure in Stripe. Medusa does not keep the money as refunded after that failure. | API | Automated |
| REE-11 | 13 | Payment with a method that simulates a pending refund | Refund 1500. While pending, it is not shown as money returned; once completed, both systems show 1500. | API | Automated |
| REE-12 | 14 | Payment captured for 4050 | Refund 1000 directly in Stripe. Medusa reflects the refund and a balance of 3050 within the defined time limit. | API | Automated |
| REE-13 | 18 | Fully refunded payment | Try another refund from the admin. The action is disabled or rejected, with no extra refund. | UI + API | Automated |
| SYN-01 | 19 | Authorized payment with delayed delivery of its event | Capture in Stripe and deliver the original event later. Medusa recovers the status and records 4050 captured. | API + SQL | Automated |
| SYN-02 | 19, 22 | Own batch with one undelivered event and correct control operations | Reconcile. The check flags the out-of-sync operation and does not flag the correct ones. | API + SQL | Automated |
| SYN-03 | 20 | Capture already processed; original event identified | Deliver the same capture event again. The capture and its amount are not duplicated. | API + SQL | Automated |
| SYN-04 | 20 | Authorization processed; original event identified | Deliver the same authorization event again. No new order or authorization holding funds appears. | API + SQL | Automated |
| CON-01 | 21 | Own batch with payments in different statuses and identified failed attempts | Extract and match the data. Each payment matches the correct Stripe payment; no missing, duplicate or wrong links. | API + SQL | Automated |
| CON-02 | 21 | Isolated copy of an own batch, with one link deleted and one wrong | Run the link check. It detects both changes with no false positives. | SQL | Automated |
| CON-03 | 22 | Own batch with verified links | Compare currency, authorization, captures, refunds and equivalent statuses. No differences. | API + SQL | Automated |
| CON-04 | 22 | Isolated copy of an own batch with known differences | Run the checks. They detect the altered amounts, currency, status and refund without flagging correct records. | SQL | Automated |

\* Automation of the Stripe test 3DS challenge is to be confirmed during exploration. If it is not reliable, TDS-01, TDS-02, TDS-03 and TDS-05 become manual cases with evidence.

## 7. Open items for exploration

- Estimate the probability of each risk.
- Confirm the installed Medusa version, the API routes and the fields used to read amounts and statuses.
- Check whether partial capture is supported (CAP-03).
- Record which entities and statuses remain after a declined attempt, a cancelled authorization and a cancelled 3DS challenge (CAP-05, CAP-06, TDS-03).
- Confirm whether the Stripe test 3DS challenge can be automated reliably.
- Define how to deliver a delayed or duplicate webhook event locally, and the time limit for checking synchronization.
- Configure the base fixture: region, currency, and no taxes or discounts.
- Identify the tables and columns used for reconciliation in SQL.
