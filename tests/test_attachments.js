// tests/test_attachments.js
// Automated verification of Image & Document Sharing + Persistence + Delete
const WebSocket = require('../bridge/node_modules/ws');
const assert = require('assert');

const WS_URL = 'ws://127.0.0.1:3001';

function connectClient(username) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS_URL);
    const listeners = [];

    ws.on('open', () => {
      ws.send(JSON.stringify({ type: 'auth', username }));
    });

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        for (const l of [...listeners]) l(msg);
      } catch (e) {}
    });

    const client = {
      ws,
      username,
      userId: null,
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
      client.userId = auth.user.id;
      resolve(client);
    }).catch(reject);

    ws.on('error', reject);
  });
}

async function run() {
  console.log('--- Testing Image & Document Sharing ---');
  const ts = Date.now();
  const alice = await connectClient(`Alice_Att_${ts}`);
  const bob = await connectClient(`Bob_Att_${ts}`);
  console.log('✓ Alice & Bob connected over WebSocket');

  // 1. Send an Image attachment
  const sampleImage = {
    fileName: 'diagram.png',
    mimeType: 'image/png',
    fileSize: 68,
    category: 'image',
    dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  };

  alice.send({
    type: 'message',
    conversationId: 'public_general',
    text: 'Check out this diagram',
    attachment: sampleImage
  });

  const bobImgMsg = await bob.waitFor(m => m.type === 'message' && m.attachment && m.attachment.fileName === 'diagram.png');
  assert.strictEqual(bobImgMsg.kind, 'image');
  assert.strictEqual(bobImgMsg.attachment.category, 'image');
  assert.strictEqual(bobImgMsg.attachment.dataUrl, sampleImage.dataUrl);
  console.log('✓ Bob received image attachment in real-time:', bobImgMsg.id);

  // 2. Send a Document attachment (no caption text)
  const sampleDoc = {
    fileName: 'project_notes.pdf',
    mimeType: 'application/pdf',
    fileSize: 42,
    category: 'document',
    dataUrl: 'data:application/pdf;base64,JVBERi0xLjQK'
  };

  bob.send({
    type: 'message',
    conversationId: 'public_general',
    text: '',
    attachment: sampleDoc
  });

  const aliceDocMsg = await alice.waitFor(m => m.type === 'message' && m.attachment && m.attachment.fileName === 'project_notes.pdf');
  assert.strictEqual(aliceDocMsg.kind, 'document');
  assert.strictEqual(aliceDocMsg.attachment.category, 'document');
  console.log('✓ Alice received document attachment (no caption) in real-time:', aliceDocMsg.id);

  // 3. Verify persistence in fetch_history
  alice.send({ type: 'fetch_history', conversationId: 'public_general', limit: 20 });
  const hist = await alice.waitFor(m => m.type === 'history' && m.conversationId === 'public_general');
  const foundImg = hist.messages.find(m => m.id === bobImgMsg.id);
  const foundDoc = hist.messages.find(m => m.id === aliceDocMsg.id);
  assert(foundImg && foundImg.attachment && foundImg.attachment.fileName === 'diagram.png', 'Image must persist in history');
  assert(foundDoc && foundDoc.attachment && foundDoc.attachment.fileName === 'project_notes.pdf', 'Document must persist in history');
  console.log('✓ Both image and document attachments persisted in SQLite history');

  // 4. Verify Delete for Everyone clears attachment
  alice.send({
    type: 'delete_message',
    messageId: bobImgMsg.id,
    conversationId: 'public_general',
    deleteMode: 'for_everyone'
  });
  await bob.waitFor(m => m.type === 'message_deleted' && m.messageId === bobImgMsg.id && m.deleteMode === 'for_everyone');

  bob.send({ type: 'fetch_history', conversationId: 'public_general', limit: 20 });
  const histAfter = await bob.waitFor(m => m.type === 'history' && m.conversationId === 'public_general');
  const deletedImg = histAfter.messages.find(m => m.id === bobImgMsg.id);
  assert.strictEqual(deletedImg.kind, 'deleted');
  assert.strictEqual(deletedImg.attachment, undefined, 'Deleted message must not expose attachment');
  console.log('✓ Delete for Everyone cleared image attachment cleanly');

  alice.close();
  bob.close();
  console.log('>>> ALL IMAGE & DOCUMENT SHARING TESTS PASSED! <<<');
  process.exit(0);
}

run().catch(err => {
  console.error('Attachment test failed:', err);
  process.exit(1);
});
