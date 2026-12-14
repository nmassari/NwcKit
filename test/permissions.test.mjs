import test from "node:test";
import assert from "node:assert/strict";
import { NwcKit } from "../dist/index.js";

test("connection permissions come from private get_info and distinguish scheduler roles", async () => {
  const client = new NwcKit({ connection: {
    secret: "1".padStart(64, "0"),
    walletPubkey: "79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
    relayUrl: "wss://relay.example.org"
  } });
  client.request = async method => {
    assert.equal(method, "get_info");
    return { methods: ["create_subscription_authorization", "revoke_subscription_authorization"] };
  };
  const parent = await client.getCapabilities(await client.getConnectionInfo());
  assert.equal(parent.canCreateSubscriptionAuthorization, true);
  assert.equal(parent.canRevokeSubscriptionAuthorization, true);
  assert.equal(parent.canPayInvoice, false);
  const child = await client.getCapabilities({ methods: ["pay_subscription_invoice"] });
  assert.equal(child.canPaySubscriptionInvoice, true);
  assert.equal(child.canCreateSubscriptionAuthorization, false);
  assert.equal(child.canRevokeSubscriptionAuthorization, false);
  const invalid = await client.getCapabilities({ methods: "pay_invoice" });
  assert.equal(invalid.canPayInvoice, false);
});
