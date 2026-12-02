// tests/test_profile_and_multi_attachments.js
// Verifies multiple attachments per message and Profile update (username, details, PIN)
const WebSocket = require('../bridge/node_modules/ws');
const assert = require('assert');

const WS_URL = 'ws://127.0.0.1:3001';

function connectClient(username, pin) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS_URL);
    const listeners = [];

    ws.on('open', () => {
      ws.send(JSON.stringify({ type: 'auth', username, ...(pin ? { pin } : {}) }));
    });

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        for (const l of [...listeners]) l(msg);
      } catch (e) {}
    });

    const client = {
      ws,
      send(obj) {
        ws.send(JSON.stringify(obj));
      },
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
      close() {
        try { ws.close(); } catch (e) {}
      }
    };

    client.waitFor(m => m.type === 'auth_success').then(auth => {
      client.user = auth.user;
      resolve(client);
    }).catch(reject);

    ws.on('error', reject);
  });
}

async function run() {
  console.log('--- Testing Multi-Attachments & Profile Management ---');
  const ts = Date.now();
  const aliceName = `Alice_Prof_${ts}`;
  const bobName = `Bob_Prof_${ts}`;

  const alice = await connectClient(aliceName, '1111');
  const bob = await connectClient(bobName, '2222');
  console.log('✓ Alice & Bob authenticated');

  // 1. Test multiple attachments in a single message
  const multiAtts = [
    {
      fileName: 'spec.pdf',
      mimeType: 'application/pdf',
      fileSize: 120,
      category: 'document',
      dataUrl: 'data:application/pdf;base64,JVBERi0xLjQK'
    },
    {
      fileName: 'notes.txt',
      mimeType: 'text/plain',
      fileSize: 45,
      category: 'document',
      dataUrl: 'data:text/plain;base64,SGVsbG8='
    },
    {
      fileName: 'preview.png',
      mimeType: 'image/png',
      fileSize: 68,
      category: 'image',
      dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    }
  ];

  alice.send({
    type: 'message',
    conversationId: 'public_general',
    text: 'Here are 3 files',
    attachments: multiAtts
  });

  const bobMultiMsg = await bob.waitFor(m => m.type === 'message' && Array.isArray(m.attachments) && m.attachments.length === 3);
  assert.strictEqual(bobMultiMsg.attachments[0].fileName, 'spec.pdf');
  assert.strictEqual(bobMultiMsg.attachments[1].fileName, 'notes.txt');
  assert.strictEqual(bobMultiMsg.attachments[2].fileName, 'preview.png');
  console.log('✓ Bob received all 3 attachments in one message in real-time');

  // 2. Test duplicate username rejection on profile update
  alice.send({
    type: 'update_profile',
    username: bobName,
    displayName: 'Alice K',
    bio: 'Testing'
  });
  const dupFail = await alice.waitFor(m => m.type === 'profile_update_failed');
  assert(dupFail.error.toLowerCase().includes('already taken'));
  console.log('✓ Duplicate username rejected on profile update:', dupFail.error);

  // 3. Test valid profile update (username + displayName + bio + email + PIN)
  const newAliceName = `Alice_Updated_${ts}`;
  alice.send({
    type: 'update_profile',
    username: newAliceName,
    displayName: 'Alice Kulkarni',
    bio: 'Software Engineer',
    email: 'alice@example.com',
    currentPin: '1111',
    newPin: '5678'
  });

  const [profRes, bobNotified] = await Promise.all([
    alice.waitFor(m => m.type === 'profile_updated'),
    bob.waitFor(m => m.type === 'user_updated' && m.user && m.user.username === newAliceName)
  ]);

  assert.strictEqual(profRes.user.username, newAliceName);
  assert.strictEqual(profRes.user.displayName, 'Alice Kulkarni');
  assert.strictEqual(profRes.user.bio, 'Software Engineer');
  assert.strictEqual(profRes.user.email, 'alice@example.com');
  assert.strictEqual(bobNotified.user.displayName, 'Alice Kulkarni');
  console.log('✓ Profile updated & broadcast to Bob in real-time');

  alice.close();
  bob.close();

  // 4. Verify Alice can login with her NEW username and NEW PIN
  const aliceReauth = await connectClient(newAliceName, '5678');
  assert.strictEqual(aliceReauth.user.displayName, 'Alice Kulkarni');
  assert.strictEqual(aliceReauth.user.bio, 'Software Engineer');
  console.log('✓ Re-authenticated with updated username & new PIN');
  aliceReauth.close();

  console.log('>>> ALL MULTI-ATTACHMENT & PROFILE TESTS PASSED! <<<');
  process.exit(0);
}

run().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
