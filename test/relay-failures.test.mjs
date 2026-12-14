import test from "node:test";
import assert from "node:assert/strict";
import { NwcKit } from "../dist/index.js";

function fixture(publish) {
  const client = new NwcKit({ timeoutMs: 2000, connection: {
    secret: "1".padStart(64, "0"),
    walletPubkey: "79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798",
    relayUrl: "wss://relay.example.org"
  } });
  client.pool = { publish, close() {} };
  client.connected = true;
  return client;
}

for (const mode of ["throw", "reject", "empty"]) {
  test("publish failure releases pending request without retry: " + mode, async () => {
    let attempts = 0;
    const client = fixture(() => {
      attempts++;
      if (mode === "throw") throw new Error("offline");
      return mode === "empty" ? [] : [Promise.reject(new Error("offline"))];
    });
    await assert.rejects(client.getConnectionInfo(), {code:"RELAY_ERROR"});
    assert.equal(client.pending.size, 0);
    assert.equal(attempts, 1);
    client.destroy();
  });
}

test("destroy immediately settles in-flight requests", async () => {
  let published;
  const sent = new Promise(resolve => { published = resolve; });
  const client = fixture(() => { published(); return [Promise.resolve("ok")]; });
  const check = assert.rejects(client.getConnectionInfo(), {code:"DISCONNECTED"});
  await sent;
  client.destroy();
  await check;
  assert.equal(client.pending.size, 0);
});

test("disconnect invalidates an unfinished handshake for all callers", async () => {
  const client = fixture();
  client.connected = false;
  let finish;
  client.openRelayConnection = () => new Promise(resolve => { finish = resolve; });
  const checks = [client.connect(), client.connect()].map(p => assert.rejects(p, {code:"DISCONNECTED"}));
  await client.disconnect();
  finish();
  await Promise.all(checks);
  assert.equal(client.connected, false);
});
