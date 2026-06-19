/**
 * VANILLA AI — Baileys WhatsApp Connection Template
 * COPYRIGHT, VANILLA SOFTWARES ECOSYSTEM
 * 
 * A clean boilerplate for generating a WhatsApp QR code, persisting sessions,
 * and listening for incoming messages to integrate with local AI models like Ollama.
 */

const { 
  default: makeWASocket, 
  useMultiFileAuthState, 
  DisconnectReason, 
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const fs = require('fs');

// ── Suppress libsignal decryption noise ─────────────────────────────────────
const _origLog   = console.log;
const _origError = console.error;
const _origWarn  = console.warn;

const NOISE_PATTERNS = [
  'Bad MAC', 'Failed to decrypt', 'session_cipher', 'MessageCounterError',
  'Closing open session', 'Closing session:', 'SessionEntry', '_chains:',
  'chainKey:', 'chainType:', 'registrationId:', 'currentRatchet:',
  'ephemeralKeyPair:', 'lastRemoteEphemeralKey:', 'previousCounter:',
  'rootKey:', 'indexInfo:', 'baseKey:', 'baseKeyType:', 'remoteIdentityKey:',
  'pendingPreKey:', 'signedKeyId:', 'preKeyId:', 'messageKeys:', '<Buffer',
  'at Object.verifyMAC', 'at SessionCipher', 'at async SessionCipher',
  'queue_job.js', 'crypto.js', 'libsignal/src/', 'as awaitable'
];

function isBaileysNoise(...args) {
  const text = args.map(a => (typeof a === 'string' ? a : '')).join(' ');
  return NOISE_PATTERNS.some(p => text.includes(p));
}

console.log   = (...args) => { if (!isBaileysNoise(...args)) _origLog(...args);   };
console.error = (...args) => { if (!isBaileysNoise(...args)) _origError(...args); };
console.warn  = (...args) => { if (!isBaileysNoise(...args)) _origWarn(...args);  };
// ─────────────────────────────────────────────────────────────────────────────

// Config
const SESSION_DIR = './sessions';
if (!fs.existsSync(SESSION_DIR)) fs.mkdirSync(SESSION_DIR, { recursive: true });

// Minimal logger to silence Baileys internal debug logs
const baileysLogger = pino({ level: 'silent' });

async function startBot() {
  console.log('Initializing WhatsApp Connection...');

  // 1. Setup Session Auth State (Stores login so you don't scan QR every time)
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
  
  // 2. Fetch WhatsApp Web Version
  const { version, isLatest } = await fetchLatestBaileysVersion();
  console.log(`Using WhatsApp Web v${version.join('.')} (isLatest: ${isLatest})`);

  // 3. Create Connection Socket
  const sock = makeWASocket({
    version,
    logger: baileysLogger,
    printQRInTerminal: false, // We print it manually for cleaner output
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, baileysLogger),
    },
    generateHighQualityLinkPreview: true,
    browser: ['Vanilla Softwares Template', 'Chrome', '1.0.0'],
    markOnlineOnConnect: true,
    syncFullHistory: false
  });

  // 4. Handle Connection Lifecycle & QR Generation
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    // Display QR Code
    if (qr) {
      console.log('\n[!] Please scan the QR code below with your WhatsApp app:');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const reason = lastDisconnect?.error?.output?.statusCode;
      const loggedOut = reason === DisconnectReason.loggedOut;
      
      if (loggedOut) {
        console.error('\n[!] Device logged out. Please delete the "sessions" folder and restart to generate a new QR code.');
        process.exit(1);
      } else {
        console.log('\n[*] Connection closed. Reconnecting...');
        setTimeout(startBot, 5000);
      }
    } else if (connection === 'open') {
      console.log('\n[✓] Successfully connected to WhatsApp!');
    }
  });

  // 5. Handle Incoming Messages (Ollama Integration Hook)
  sock.ev.process(async (events) => {
    // Save session credentials
    if (events['creds.update']) {
      await saveCreds();
    }

    // Process new messages
    if (events['messages.upsert']) {
      const m = events['messages.upsert'];
      
      // Only process new, incoming messages (not history append)
      if (m.type !== 'notify') return;

      for (const msg of m.messages) {
        // Ignore status updates
        if (msg.key.remoteJid === 'status@broadcast') continue;
        // Ignore messages sent by the bot itself
        if (msg.key.fromMe) continue;

        // Extract message text (handles plain text and extended/replied text)
        const text = msg.message?.conversation || msg.message?.extendedTextMessage?.text || '';
        
        if (text) {
          console.log(`[MSG] From: ${msg.pushName} - ${text}`);
          
          // =================================================================
          // 💡 OLLAMA INTEGRATION POINT 💡
          // Send `text` to your local Ollama API (e.g., http://localhost:11434/api/generate)
          // Wait for the response, then send it back using sock.sendMessage
          // =================================================================
          
          /* Example:
          const aiResponse = await fetchOllama(text);
          await sock.sendMessage(msg.key.remoteJid, { text: aiResponse });
          */
        }
      }
    }
  });
}

startBot();
