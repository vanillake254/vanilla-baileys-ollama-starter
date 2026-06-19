# Vanilla AI — Baileys & Ollama Starter Template

A clean, production-ready boilerplate extracted from the **Vanilla AI Ecosystem**. This template demonstrates how to securely connect to WhatsApp Multi-Device using `@whiskeysockets/baileys`, generate an authentication QR code in your terminal, and hook incoming messages into a local AI model like **Ollama**.

COPYRIGHT, VANILLA SOFTWARES ECOSYSTEM.

## 🚀 Getting Started

### 1. Install Dependencies
Make sure you have Node.js installed, then run:
```bash
npm install
```

### 2. Start the Bot
```bash
npm start
```
A QR code will be generated in your terminal. Open WhatsApp on your phone > Linked Devices > Link a Device, and scan the QR code. Once scanned, your session will be saved in the `sessions/` folder so you won't need to scan it again.

## 🧠 Integrating Local Ollama Models

This template is specifically designed to be easily integrated with local AI models running via [Ollama](https://ollama.ai/).

1. Install Ollama and run a local model (e.g., `ollama run llama3`).
2. Open `index.js` and locate the **OLLAMA INTEGRATION POINT**.
3. Use a standard HTTP fetch or the `axios` library to send the incoming WhatsApp message text to Ollama's local API endpoint.

### Example Ollama Fetch Code:
```javascript
const axios = require('axios');

async function fetchOllama(prompt) {
  try {
    const response = await axios.post('http://localhost:11434/api/generate', {
      model: "llama3", // The local model you have installed
      prompt: prompt,
      stream: false
    });
    return response.data.response;
  } catch (err) {
    console.error("Ollama Error:", err);
    return "Sorry, my AI engine is currently offline.";
  }
}
```

## 🛠️ Troubleshooting (If you get stuck)

- **QR Code isn't scanning:** Ensure your terminal window is large enough so the QR code doesn't warp. You can adjust your terminal zoom level.
- **Connection keeps dropping:** Delete the `sessions` folder and run `npm start` again to generate a fresh QR code. Sometimes WhatsApp forcefully invalidates old multi-device sessions.
- **Ollama connection refused:** Ensure Ollama is actively running in the background and that `http://localhost:11434` is accessible.

---
*Created with excellence by Vanilla Softwares, Nairobi.* 🍦🇰🇪
