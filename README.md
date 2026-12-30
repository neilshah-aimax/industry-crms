# Six industry CRMs, one engine

Each CRM follows a person from first enquiry to loyal customer, reminds the team what to do at every stage, and shows where people are lost and why. The engine is shared. The understanding of each industry is not.

| Industry | Live demo | When a sale really counts | A good ending that looks like churn |
|---|---|---|---|
| Retail bank | [bank-crm-demo](https://bank-crm-demo.vercel.app) | Three payments made by the customer, not an account opened | Loan paid off early |
| Insurance | [insurance-company-crm-demo](https://insurance-company-crm-demo.vercel.app) | The 30-day return window has passed | Covered by a new employer |
| Wealth management | [wealth-management-crm-demo](https://wealth-management-crm-demo.vercel.app) | Three monthly instalments paid | The goal was reached |
| Consumer goods | [consumer-crm-demo](https://consumer-crm-demo.vercel.app) | Delivered and past the return period | Buys the brand on a quick-delivery app |
| Hospital | [hospital-patient-crm-demo](https://hospital-patient-crm-demo.vercel.app) | Came back for the follow-up the doctor asked for | Recovered |
| Restaurants | [restaurant-crm-demo](https://restaurant-crm-demo.vercel.app) | Paid, and we know who they are | Moved to another city |

The six share one site and one set of code. No sign-in is needed. Every visitor gets a private copy with invented people, which clears within two hours.

## What to try

1. **Today** lists who to call, which messages are ready and who may leave.
2. **Pipeline** is a board. Drag a card to the next stage, or to the bottom of the screen if the person was lost.
3. **Funnel** says which stage to fix first. Press any stage to see the reasons people gave, and what the numbers suggest.
4. **Channels** follows each channel to the customers who stayed. The cheapest lead is rarely the cheapest customer. Open a channel and press *Send a test lead*.
5. **After the sale** uses each industry’s own yardstick, such as 13th-month persistency for life insurance.
6. **Reminders** changes who is contacted, when, and in what words.
7. **Why it works this way** explains the choices for that industry, with sources.

## How the thinking works

- **Which stage to fix first.** The first stage always loses the most people, so ranking by loss is useless. Here each stage is ranked by the value of the people who could have been kept, times their chance of finishing the later stages.
- **What causes people to leave.** Two answers sit side by side: the reason the team recorded, and the details that go together with losing people. A detail appears only when the gap passes a 99% test with at least 25 people on each side, and never for a stage that came before the detail was known. The screen says it is a hint, not proof.
- **Right to let go.** Declining someone who cannot repay is the system working. These losses are counted apart.
- **Fair rates.** People still in a stage are not counted as failures, and retention counts only those who joined long enough ago.
- **Safeguards.** Some stages cannot be passed until points are ticked, such as consent for each bank product. Offers need their own permission, and polite hours.

## How it is built

Next.js 16 and TypeScript, with no other libraries at run time apart from a font and icons. An industry is one file in [`lib/industries`](lib/industries), and the screens never mention an industry by name. Adding a seventh means writing one more file.

| Where | What |
|---|---|
| `lib/types.ts` | What an industry is made of |
| `lib/funnel.ts` | Funnel, causes, retention and channel sums |
| `lib/nudges.ts` | Who should be contacted, when, and what stops it |
| `lib/inbound.ts` | Reads leads from Meta, Google, Shopify, call systems and ordinary forms |
| `lib/sample.ts` | Invents the people |
| `tests/` | 24 tests, and a check that opens all 318 screens |

`npm ci`, then `npm run check`, or `npm run build` and `npm start`.

## What is not real yet

- People, costs and conversion rates are invented. Some causes are planted on purpose, and a test checks that the analysis finds them without raising false alarms.
- Records live in memory. Real use needs a database and staff sign-in. Both exist in my [Community CRM](https://github.com/neilshah-aimax/community-crm).
- Messages are recorded, not sent. Lead connections were tested with sample deliveries, not live accounts.
- The rules were checked on 30 December 2026. Have them reviewed before real use.

Designed and directed by Neil Shah, and built with AI coding tools.
