#!/usr/bin/env node
const http = require('http');

function sendMessage(message) {
  const json = JSON.stringify(message);
  const buffer = Buffer.from(json, 'utf8');
  const lengthBuffer = Buffer.alloc(4);
  lengthBuffer.writeUInt32LE(buffer.length, 0);
  process.stdout.write(lengthBuffer);
  process.stdout.write(buffer);
}

// Forward to Passvault main app
function forwardToApp(message) {
  const req = http.request({
    hostname: '127.0.0.1',
    port: 39421, // Arbitrary port for Passvault IPC
    path: '/native-messaging',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, (res) => {
    let body = '';
    res.on('data', chunk => body += chunk);
    res.on('end', () => {
      try {
        sendMessage(JSON.parse(body));
      } catch (e) {
        sendMessage({ error: 'Failed to parse app response' });
      }
    });
  });

  req.on('error', (e) => {
    sendMessage({ error: 'Passvault app is not running or locked.', details: e.message });
  });

  req.write(JSON.stringify(message));
  req.end();
}

// Read from stdin
let chunks = [];
let chunkLen = 0;
let expectedLen = null;

process.stdin.on('readable', () => {
  let chunk;
  while ((chunk = process.stdin.read()) !== null) {
    chunks.push(chunk);
    chunkLen += chunk.length;

    if (expectedLen === null && chunkLen >= 4) {
      const buffer = Buffer.concat(chunks);
      expectedLen = buffer.readUInt32LE(0);
      chunks = [buffer.slice(4)];
      chunkLen -= 4;
    }

    if (expectedLen !== null && chunkLen >= expectedLen) {
      const buffer = Buffer.concat(chunks);
      const messageBuf = buffer.slice(0, expectedLen);
      
      chunks = [buffer.slice(expectedLen)];
      chunkLen -= expectedLen;
      expectedLen = null;

      try {
        const message = JSON.parse(messageBuf.toString('utf8'));
        forwardToApp(message);
      } catch (e) {
        sendMessage({ error: 'Failed to parse incoming message' });
      }
    }
  }
});
