# NwcKit

[![npm](https://img.shields.io/npm/v/nwckit)](https://www.npmjs.com/package/nwckit)
[![license](https://img.shields.io/npm/l/nwckit)](https://github.com/nmassari/nwckit/blob/main/LICENSE)

Browser-first TypeScript toolkit for Nostr Wallet Connect, Lightning payments, merchant-bound recurring subscriptions and asset-aware swap flows.

**NwcKit** lets web apps connect to a user's NWC wallet, inspect wallet state, create invoices, pay invoices and call supported Lightning/on-chain swap methods over the same encrypted Nostr session.

No custody. No wallet switching. No node management in your frontend.

> Think: a Nostr-native wallet action layer for Bitcoin apps.

NwcKit can also generate the NWC client identity in the browser. A provider only
needs the resulting public key; the client secret can remain on the user's device.

**Try the live wallet demo:** [EasyCryptoSend](https://easycryptosend.it)

---

## What's new in 0.1.15

- Read [connection permissions](#connection-permissions-and-subscription-grants) with `getConnectionInfo()` and distinguish parent credentials from subscription schedulers.
- List and revoke recurring payment grants with typed requests on compatible wallets.
- Handle [relay failures and cancellation](#request-limits-and-relay-failures) without automatically resending payments.

## 30-second example

```ts
import {
  BTC_MAINNET_LIGHTNING,
  BTC_MAINNET_ONCHAIN,
  NwcKit,
  parseNwcUri,
} from "nwckit";

const connection = parseNwcUri("nostr+walletconnect://...");

const client = new NwcKit({ connection });

await client.connect();

await client.payInvoice("lnbc...");

const assetBalances = await client.getAssetBalances();

const usdtInvoice = await client.makeTaprootAssetInvoice({
  asset: "LNUSDT",
  amount: "10.50",
  unit: "USDT",
  description: "USDT Lightning payment",
});

const invoice = await client.makeInvoice({
  amount: 2100,
  description: "Premium access",
});

if (await client.supportsSwaps()) {
  const swap = await client.createSwap({
    direction: "lightning_to_onchain",
    sendAsset: BTC_MAINNET_LIGHTNING,
    receiveAsset: BTC_MAINNET_ONCHAIN,
    amount: { value: "2100", unit: "sat" },
    receiveAddress: "bc1q...",
  });
}

await client.disconnect();
```

### Client-owned connection secret

```ts
import { buildNwcUri, generateNwcClientIdentity } from "nwckit";

const identity = generateNwcClientIdentity();

// Send only identity.publicKey to the wallet provisioning service.
const provisioned = await provisionWallet(identity.publicKey);

// Build the bearer credential locally. The provider never receives the secret.
const nwcUri = buildNwcUri({
  walletPubkey: provisioned.walletPubkey,
  relayUrl: provisioned.relayUrl,
  secret: identity.secret,
});
```

---

## What it does

NwcKit acts as a bridge between a browser app and a user's wallet service using **Nostr Wallet Connect** (NIP-47).

It supports standard wallet actions:

* Connect to an NWC wallet
* Read wallet info and balance
* Create Lightning invoices
* Pay Lightning invoices
* Look up invoices
* List transactions

It also supports experimental NWC swap extensions, when the connected wallet service advertises them:

* Create on-chain to Lightning swaps
* Create Lightning to on-chain swaps
* Request BTC, LNBTC, USDT Taproot Assets and LNUSDT routes with explicit asset metadata
* Read swap status
* Refresh swap status from the swap provider

It also includes experimental Taproot Asset Lightning helpers for compatible wallet services:

* Read Taproot Asset balances
* Create LNUSDT invoices
* Pay LNUSDT invoices

The swap flow is exposed through the NWC session, so the browser app keeps using one client for wallet actions and supported swaps.

NwcKit also includes an experimental encrypted Nostr app-message layer for EasyCryptoSend-style payment notifications and subscription scheduling. This layer is separate from NWC wallet commands and is designed for wallet-to-wallet business messages such as subscription offers, invoice requests and invoice responses.

---

## Architecture

NwcKit is the browser SDK used by your app. The connected wallet service remains responsible for wallet operations and, when supported, server-side coordination with services such as OnchainBridge and Boltz.

Typical flow:

```text
User wallet
   ^
   | encrypted NWC requests over Nostr
   v
Web app -> NwcKit -> Nostr relay -> wallet service
                                  -> optional swap backend -> Boltz
```

This keeps the app non-custodial while still giving it a compact API for Lightning and supported swap operations.

---

## Features

* Nostr Wallet Connect URI parsing
* NWC URI validation helper
* Relay connection handling
* Encrypted request/response flow
* Automatic NIP-44 v2 negotiation with NIP-04 fallback for legacy wallets
* Browser-first TypeScript API
* Standard NWC Lightning methods
* Experimental NWC Taproot Asset Lightning methods
* Experimental NWC swap methods with explicit asset metadata
* Wallet capability detection
* BTC and USDT mainnet asset presets for swap requests
* Sats-based public amounts with msat normalization internally
* Built-in timeout and typed error handling
* Debug logging option
* Experimental encrypted Nostr app messages for subscription scheduling
* Pull-invoice validation helpers using one-time request codes
* Signed merchant subscription offers and QR-safe `nostr:naddr` references
* Policy-bound recurring-payment execution and wallet-side revocation

---

## Status

**Alpha: functional and evolving.**

Implemented:

* `get_info`
* `get_balance`
* `make_invoice`
* `pay_invoice`
* `lookup_invoice`
* `list_transactions`
* `get_taproot_asset_balances`
* `make_taproot_asset_invoice`
* `pay_taproot_asset_invoice`
* `pay_subscription_invoice`
* `revoke_subscription`
* `create_swap`
* `get_swap`
* `refresh_swap`
* `NostrPaymentMessages`
* subscription app-message types and invoice-response validation helpers
* signed merchant offer creation, verification, publication and loading helpers

Notes:

* API surface may change before v1
* Swap methods require a compatible wallet service
* Cross-wallet compatibility is still being expanded
* NIP-44 v2 is preferred when advertised by the wallet; NIP-04 remains available for legacy wallets

### Compatibility and extension status

| Area | Status | Interoperability |
| --- | --- | --- |
| Standard wallet actions | NIP-47 | Works with wallets advertising the corresponding standard methods |
| NIP-44 v2 transport | Preferred | Falls back to NIP-04 for legacy wallet services |
| Gift-wrapped app messages | Opt-in | Uses NIP-59 kind `1059`; legacy kind `31947` remains accepted during migration |
| Taproot Asset methods | Experimental extension | Requires a provider advertising the methods and enforcing asset identity |
| Asset-aware swaps | Experimental extension | Requires a compatible provider and swap backend |
| Merchant-bound recurring payments | Experimental proposal | Requires a dedicated scheduler connection and provider-side policy enforcement |

NwcKit does not grant a client capabilities merely because it requests them. The connected wallet service remains authoritative for permissions, spending limits, merchant identity, expiry, revocation and replay protection. Agent labels such as “Mesh” are application metadata, not proof of identity or permission.

---

## Installation

```bash
npm install nwckit
```

---

## NWC URI format

```text
nostr+walletconnect://<wallet_pubkey>?relay=<relay_url>&secret=<secret>
```

Example:

```text
nostr+walletconnect://abcdef123456...?relay=wss%3A%2F%2Frelay.example.com&secret=0123456789abcdef...
```

---

## Quick start

```ts
import { NwcKit, parseNwcUri } from "nwckit";

const connection = parseNwcUri(
  "nostr+walletconnect://abcdef1234...?relay=wss%3A%2F%2Frelay.example.com&secret=012345..."
);

const client = new NwcKit({
  connection,
  timeoutMs: 15000,
  debug: false,
  onConnectionStateChange: (state, detail) => {
    console.log("NWC connection:", state, detail ?? "");
  },
});

await client.connect();

const info = await client.getInfo();
const balance = await client.getBalance();

const invoice = await client.makeInvoice({
  amount: 21000,
  description: "Test payment",
});

await client.payInvoice({
  invoice: invoice.invoice,
});

await client.lookupInvoice({
  payment_hash: invoice.payment_hash,
});

await client.listTransactions({ limit: 10 });

const assets = await client.getAssetBalances();

const usdtLightningInvoice = await client.makeTaprootAssetInvoice({
  asset: "LNUSDT",
  amount: "25.00",
  unit: "USDT",
  description: "USDT Lightning invoice",
});

await client.payTaprootAssetInvoice({
  asset: "LNUSDT",
  invoice: "ln...",
  amount: "25.00",
  unit: "USDT",
});

await client.disconnect();
```

---

## Experimental subscription messages

The standards-oriented recurring-payment work is documented separately from
the EasyCryptoSend application-message layer:

* [NWC-XX Merchant-Bound Recurring Payments pre-proposal](docs/nwc-recurring-payments/XX.md)
* [Compatibility review against NWC-08 and NWC-13](docs/nwc-recurring-payments/COMPATIBILITY.md)
* [Draft issue for maintainer review](docs/nwc-recurring-payments/PROPOSAL_ISSUE.md)

The app-message layer uses encrypted Nostr events with:

```text
kind: 31947
protocol: ecs-subscriptions
version: 0.1
```

It is intended for flows where two wallets coordinate a recurring payment without giving a server custody of customer payment authority.

MVP message types:

* `subscription.offer`
* `subscription.accepted`
* `subscription.invoice_request`
* `subscription.invoice_response`
* `subscription.authorization_request`
* `subscription.authorization_granted`
* `subscription.revoke`
* `subscription.revoked`
* `subscription.payment_sent`
* `subscription.payment_failed`
* `subscription.cancel`

### Signed merchant offers and QR references

Merchants can publish a signed, public subscription offer without placing an NWC credential or private key in the QR code. The QR contains a `nostr:naddr` pointer; the customer loads the referenced event and NwcKit verifies its signature, merchant pubkey, event kind, offer identifier and terms.

Supported billing models are:

* `recurring_fixed` — the same amount every billing period
* `fixed_installments` — a fixed total split across a finite number of installments
* `recurring_variable` — a variable invoice constrained by per-payment and per-period limits

```ts
import {
  createSubscriptionOfferEvent,
  encodeSubscriptionOfferReference,
  loadSubscriptionOffer,
  publishSubscriptionOffer,
  verifySubscriptionOfferEvent,
} from "nwckit";

const unsigned = createSubscriptionOfferEvent({
  merchantPubkey,
  offer: {
    protocol: "ecs-subscriptions",
    version: "0.1",
    type: "subscription.offer",
    offerId: "energy-monthly",
    merchantName: "Example Energy",
    description: "Monthly energy service",
    billingModel: "recurring_variable",
    asset: "LNBTC",
    amount: "10000",
    unit: "sat",
    interval: "monthly",
    suggestedMaxSinglePayment: "15000",
    suggestedMaxPeriodSpend: "15000",
  },
});

// Sign with a NIP-07 signer or another merchant-controlled signer.
const signed = await window.nostr.signEvent(unsigned);
verifySubscriptionOfferEvent(signed);
await publishSubscriptionOffer(signed, ["wss://relay.example.com"]);

const qrValue = encodeSubscriptionOfferReference(signed, [
  "wss://relay.example.com",
]);
const verified = await loadSubscriptionOffer(qrValue);
```

The key safety rule is:

```text
Autopay only pays an invoice_response that answers a local, fresh, unconsumed invoice_request.
```

Example:

```ts
import {
  NostrPaymentMessages,
  generateInvoiceRequestCode,
  validateSubscriptionInvoiceResponse,
} from "nwckit";

const messages = new NostrPaymentMessages({
  privateKey: "customer_private_key_hex",
  relays: ["wss://relay.easycryptosend.it/api/relay"],
});

messages.subscribe();

const requestCode = generateInvoiceRequestCode();

await messages.send({
  recipientPubkey: merchantPubkey,
  type: "subscription.invoice_request",
  payload: {
    subscriptionId: "sub_123",
    merchantPubkey,
    customerPubkey: messages.pubkey,
    billingPeriod: "2026-07",
    requestCode,
    amountSatsExpected: 10000,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  },
});
```

The legacy `kind 31947` transport remains the default throughout the `0.1.x`
line. Applications that control both peers can opt in to NIP-59 gift wrapping:

```ts
const messages = new NostrPaymentMessages({
  privateKey: "customer_private_key_hex",
  relays: ["wss://relay.example.com"],
  transport: "giftwrap",
  acceptLegacy: true,
});
```

Gift-wrapped messages use persistent `kind 1059` envelopes and NIP-44 v2.
Receivers accept the legacy format by default during migration. Existing
applications therefore keep their current wire behavior unless they explicitly
select `giftwrap`.

When an invoice response arrives, validate it before paying:

```ts
const validation = validateSubscriptionInvoiceResponse({
  response: invoiceResponsePayload,
  pendingRequest,
});

if (validation.ok) {
  await nwc.paySubscriptionInvoice({
    subscription_id: invoiceResponsePayload.subscriptionId,
    billing_period: invoiceResponsePayload.billingPeriod,
    asset: "LNBTC",
    invoice: invoiceResponsePayload.invoice,
    amount: invoiceResponsePayload.amountSats,
    unit: "sat",
    request_code: invoiceResponsePayload.requestCode,
    merchant_event: signedMerchantEvent,
  });
}
```

`paySubscriptionInvoice()` is intentionally different from a generic `payInvoice()`: it carries the subscription id, unique billing period, one-time request code and complete signed merchant event so the provider can enforce the stored grant.

```ts
const result = await nwc.paySubscriptionInvoice({
  subscription_id: "sub_123",
  billing_period: "2026-11",
  asset: "LNBTC",
  invoice: invoiceResponsePayload.invoice,
  amount: invoiceResponsePayload.amountSats,
  unit: "sat",
  request_code: invoiceResponsePayload.requestCode,
  merchant_event: signedMerchantEvent,
});

// Revokes the dedicated subscription connection at the wallet service.
await nwc.revokeSubscription({ reason: "Cancelled by the customer" });
```

For `subscription.invoice_response`, `NostrPaymentMessages` also adds a signed
`payment_commitment` tag. It is a SHA-256 commitment over subscription id,
billing period, asset, invoice, amount, unit and request code. The wallet
provider verifies it before paying, so a compromised scheduler cannot replace
any payment field even though the event content is encrypted for the scheduler.

`pay_subscription_invoice` is intended only for a dedicated
`subscription_scheduler` NWC connection. The wallet service remains
authoritative for the granted merchant, asset, limits, billing period, expiry,
revocation and replay protection. Fields supplied by the client never expand
the server-side grant.

---

## API overview

### `parseNwcUri(uri: string): NwcConnection`

```ts
{
  walletPubkey: string;
  relayUrl: string;
  secret: string;
  lud16?: string;
}
```

### `isNwcUri(value: string): boolean`

```ts
import { isNwcUri } from "nwckit";

if (!isNwcUri(input)) {
  throw new Error("Paste a valid NWC string");
}
```

### `new NwcKit(options)`

```ts
{
  connection: NwcConnection;
  timeoutMs?: number;
  debug?: boolean;
  onConnectionStateChange?: (
    state: "connecting" | "connected" | "degraded" | "disconnected",
    detail?: string
  ) => void;
}
```

### Connection lifecycle

```ts
await client.connect();
await client.disconnect();
client.destroy();
```

Concurrent `connect()` calls share a handshake. Calling `disconnect()` invalidates an unfinished handshake and rejects pending wallet requests. Call `connect()` to reconnect. Use `destroy()` when you are finished with this client.

### Request limits and relay failures

Catch `NwcError` and inspect `code` and, when available, `requestId`.

| Code | What happened | How to respond |
| --- | --- | --- |
| `BUSY` | The client already has 64 pending requests. | Wait for outstanding requests to finish. |
| `RELAY_ERROR` | Publishing failed or returned no publish handles. | Check wallet activity before retrying. |
| `TIMEOUT` | The response deadline elapsed (default 15 seconds, configurable via `timeoutMs`). | Check whether the wallet processed the request. |
| `DISCONNECTED` | The client closed or the connection changed. | Reconnect or create a new client after destruction, then refresh permissions. |

NwcKit clears pending requests on publish failure, timeout or disconnect. A missing reply can still mean a payment succeeded. Check the invoice by payment hash or review transaction history before offering a retry.

### Wallet methods

```ts
await client.getInfo();
await client.getConnectionInfo();
await client.getBalance();

await client.makeInvoice({
  amount: 2100,
  description: "Premium access",
});

await client.payInvoice("lnbc...");

await client.lookupInvoice({
  payment_hash: "...",
});

await client.listTransactions({
  limit: 10,
  type: "incoming",
});

await client.paySubscriptionInvoice({
  subscription_id: "sub_123",
  billing_period: "2026-11",
  asset: "LNBTC",
  invoice: "lnbc...",
  amount: 10000,
  unit: "sat",
  request_code: "one-time-request-code",
  merchant_event: signedMerchantEvent,
});

await client.revokeSubscription({
  reason: "Cancelled by the customer",
});
```

### Connection permissions and subscription grants

`getInfo()` first looks for the wallet's public info event and falls back to encrypted `get_info`. Use it for discovery. For controls tied to a specific credential, call `getConnectionInfo()` after connecting. It always sends the encrypted request. Pass its result to the helpers explicitly. Without an argument they use `getInfo()`.

```ts
const info = await client.getConnectionInfo();
const grants = await client.getCapabilities(info);

if (grants.canListAuthorizations) {
  const { authorizations } = await client.request("list_authorizations", {});
  // Show these grants and let the user select one.
}
```

A parent credential may have `canCreateSubscriptionAuthorization` and `canRevokeSubscriptionAuthorization`. A scheduler may have only `canPaySubscriptionInvoice`. Check each permission independently. The provider may also return `info.subscription_scheduler_pubkey`. If discovery fails, keep privileged actions disabled. The wallet enforces the grant on every request.

The exported `SubscriptionAuthorization` type includes both identifiers, allowed methods and optional merchant, asset, spending limits and expiry. After the user confirms a specific grant, revoke it using both IDs from that record.

```ts
import type { NwcKit, SubscriptionAuthorization } from "nwckit";

async function revokeConfirmedGrant(client: NwcKit, grant: SubscriptionAuthorization) {
  const info = await client.getConnectionInfo();
  const caps = await client.getCapabilities(info);
  if (!caps.canRevokeSubscriptionAuthorization) {
    throw new Error("This connection cannot revoke grants");
  }
  const result = await client.request("revoke_subscription_authorization", {
    subscription_id: grant.subscription_id,
    authorization_id: grant.authorization_id,
  });
  return result.revoked;
}
```

These recurring payment methods are provider extensions. Revoking a grant by ID is separate from calling `revokeSubscription()`.

### Capability helpers

```ts
const info = await client.getConnectionInfo();

await client.supports("pay_invoice", info);
await client.supports("get_taproot_asset_balances", info);
await client.supports("make_taproot_asset_invoice", info);
await client.supports("pay_taproot_asset_invoice", info);
await client.supports("create_swap", info);
await client.supportsSwaps(info);

const capabilities = await client.getCapabilities(info);

if (capabilities.canSwap) {
  // Show swap UI
}
```

### Taproot Asset Lightning methods

Taproot Asset methods are experimental NWC extensions for compatible wallet services. NwcKit uses `LNUSDT` as the default asset code and `USDT` as the default unit for these helpers.

```ts
const balances = await client.getAssetBalances();

const invoice = await client.makeTaprootAssetInvoice({
  amount: "10.50",
  description: "Order #123",
});

const payment = await client.payTaprootAssetInvoice({
  invoice: invoice.invoice,
  amount: "10.50",
});
```

Underlying NWC method names:

```text
get_taproot_asset_balances
make_taproot_asset_invoice
pay_taproot_asset_invoice
```

These methods only work when the connected NWC provider advertises and implements them. Asset authenticity, such as the official USDT Taproot Asset group key, is enforced by the wallet service/provider rather than by browser code.

### Swap methods

Swap methods are experimental NWC extensions intended to be NIP-ready. They work only when the connected wallet service supports and advertises them in `get_info`.

```ts
import {
  BTC_MAINNET_LIGHTNING,
  BTC_MAINNET_ONCHAIN,
  USDT_MAINNET_LIGHTNING,
  USDT_MAINNET_TAPROOT,
} from "nwckit";

const onchainToLightning = await client.createSwap({
  // Keep the same ID when retrying the same user action.
  requestId: crypto.randomUUID().replaceAll("-", ""),
  direction: "onchain_to_lightning",
  sendAsset: BTC_MAINNET_ONCHAIN,
  receiveAsset: BTC_MAINNET_LIGHTNING,
  amount: { value: "50000", unit: "sat" },
  receiveInvoice: "lnbc...",
});

const lightningToOnchain = await client.createSwap({
  direction: "lightning_to_onchain",
  sendAsset: BTC_MAINNET_LIGHTNING,
  receiveAsset: BTC_MAINNET_ONCHAIN,
  amount: { value: "50000", unit: "sat" },
  receiveAddress: "bc1q...",
});

const status = await client.getSwapStatus({
  swapId: lightningToOnchain.swapId,
});

const refreshed = await client.refreshSwapStatus({
  swapId: lightningToOnchain.swapId,
});

const usdtToLnUsdt = await client.createSwap({
  direction: "onchain_to_lightning",
  sendAsset: USDT_MAINNET_TAPROOT,
  receiveAsset: USDT_MAINNET_LIGHTNING,
  amount: { value: "10.50", unit: "USDT" },
  receiveInvoice: "ln...",
});
```

Underlying NWC method names:

```text
create_swap
get_swap
refresh_swap
```

---

## Amount units

NwcKit exposes public amounts in sats where possible:

* `makeInvoice({ amount })` accepts sats and sends msats over NWC
* `getBalance()` returns sats
* invoice and transaction amounts are normalized to sats
* swap methods use explicit `{ value, unit }` amounts
* Taproot Asset methods use decimal string amounts with explicit units such as `USDT`

This keeps app code ergonomic while matching NWC wallet expectations internally.

---

## Security model

* Users never expose wallet private keys to the app
* Apps operate through NWC permissions
* Requests and responses are encrypted over Nostr
* NwcKit does not custody funds
* A subscription QR contains a public signed offer reference, never an NWC secret
* Recurring payments require a provider-stored grant bound to one merchant and subscription
* Revocation is enforced by the wallet service; deleting local UI state alone is not revocation
* Swap execution depends on the connected wallet service and its backend policy
* Taproot Asset identity verification is the responsibility of the connected wallet service/provider

---

## Roadmap

* Improve cross-wallet compatibility
* Complete ecosystem-wide NIP-44 rollout and retire NIP-04 after a documented migration window
* Add multi-relay support and fallback
* Harden swap-status recovery flows
* Add optional UI helpers for common wallet flows
* Stabilize v1 API

---

## Vision

NwcKit aims to become a compact browser SDK for Bitcoin apps that need more than a checkout button:

* Lightning-native web payments
* Nostr Wallet Connect app authorization
* Wallet-powered billing and paywalls
* Lightning/on-chain bridge flows via supported wallet services
* Plug-and-play Bitcoin money movement for web products

---

## Development

```bash
git clone https://github.com/nmassari/NwcKit.git
cd NwcKit
npm install
npm run build
```

---

## License

MIT

---

## Author

Nicola Massari - easycryptosend.it
