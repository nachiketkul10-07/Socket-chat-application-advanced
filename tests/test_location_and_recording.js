// tests/test_location_and_recording.js
// Verifies Live Recording Indicator + Current & Live Location Sharing + Real-Time Updates
const WebSocket = require('../bridge/node_modules/ws');
const assert = require('assert');

const WS_URL = 'ws://127.0.0.1:3001';

function connectClient(username) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS_URL);
    const listeners = [];
    ws.on('open', () => ws.send(JSON.stringify({ type: 'auth', username })));
    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        for (const l of [...listeners]) l(msg);
      } catch (e) {}
    });
    const client = {
      ws,
      send(obj) { ws.send(JSON.stringify(obj)); },
      waitFor(predicate, timeout = 5000) {
        return new Promise((res, rej) => {
          const timer = setTimeout(() => {
            const idx = listeners.indexOf(handler);
            if (idx >= 0) listeners.splice(idx, 1);
            rej(new Error(`Timeout waiting for message (${timeout}ms)`));
          }, timeout);
          function handler(msg) {
            if (predicate(msg)) {
              clearTimeout(timer);
              const idx = listeners.indexOf(handler);
              if (idx >= 0) listeners.splice(idx, 1);
              res(msg);
            }
          }
          listeners.push(handler);
        });
      },
      close() { try { ws.close(); } catch (e) {} }
    };
    client.waitFor(m => m.type === 'auth_success').then(auth => {
      client.user = auth.user;
      resolve(client);
    }).catch(reject);
    ws.on('error', reject);
  });
}

async function run() {
  console.log('--- Testing Live Recording Indicator & Live Location Sharing ---');
  const ts = Date.now();
  const alice = await connectClient(`Alice_Loc_${ts}`);
  const bob = await connectClient(`Bob_Loc_${ts}`);

  // 1. Test Live Recording broadcast
  alice.send({ type: 'recording', conversationId: 'public_general', isRecording: true });
  const recOn = await bob.waitFor(m => m.type === 'recording' && m.username === alice.user.username);
  assert.strictEqual(recOn.isRecording, true);
  console.log('✓ Bob saw Alice recording voice indicator in real-time');

  alice.send({ type: 'recording', conversationId: 'public_general', isRecording: false });
  const recOff = await bob.waitFor(m => m.type === 'recording' && m.username === alice.user.username && m.isRecording === false);
  assert.strictEqual(recOff.isRecording, false);
  console.log('✓ Bob saw Alice recording indicator stop');

  // 2. Test Live Location creation
  alice.send({
    type: 'message',
    conversationId: 'public_general',
    text: '',
    location: {
      lat: 18.4636,
      lng: 73.8682,
      accuracy: 15,
      isLive: true,
      liveExpiresAt: Math.floor(Date.now() / 1000) + 900
    }
  });

  const locMsg = await bob.waitFor(m => m.type === 'message' && m.kind === 'location' && m.location);
  assert.strictEqual(locMsg.location.isLive, true);
  assert.strictEqual(locMsg.location.lat, 18.4636);
  console.log('✓ Bob received Live Location message:', locMsg.id);

  // 3. Test Real-Time Live Location movement update
  alice.send({
    type: 'update_live_location',
    messageId: locMsg.id,
    conversationId: 'public_general',
    lat: 18.4650,
    lng: 73.8700,
    accuracy: 10
  });

  const locUpd = await bob.waitFor(m => m.type === 'live_location_updated' && m.messageId === locMsg.id);
  assert.strictEqual(locUpd.location.lat, 18.4650);
  assert.strictEqual(locUpd.location.lng, 73.8700);
  console.log('✓ Bob received real-time Live Location movement update');

  // 4. Test Stopping Live Location
  alice.send({
    type: 'update_live_location',
    messageId: locMsg.id,
    conversationId: 'public_general',
    isStopped: true
  });

  const locStop = await bob.waitFor(m => m.type === 'live_location_updated' && m.messageId === locMsg.id && m.location.isStopped);
  assert.strictEqual(locStop.location.isStopped, true);
  console.log('✓ Bob received Live Location stopped update');

  alice.close();
  bob.close();
  console.log('>>> ALL LOCATION & RECORDING TESTS PASSED! <<<');
  process.exit(0);
}

run().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
