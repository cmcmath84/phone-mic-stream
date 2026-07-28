# phone-mic-stream

Turn a phone into a wireless microphone for your PC over the local network.

The phone's browser captures mic audio with `getUserMedia` and streams it to the
PC over a WebRTC peer connection. A small Node server (Express + Socket.IO)
serves the pages and relays the WebRTC signaling — audio itself flows
peer-to-peer, so latency stays low.

## Why HTTPS with self-signed certs

Browsers only allow microphone access on secure origins, so the server must run
HTTPS even on a LAN. Generate a throwaway self-signed pair (not committed):

```
openssl req -x509 -newkey rsa:2048 -keyout key.pem -out cert.pem -days 365 -nodes -subj "/CN=phone-mic-stream"
```

## Run

```
npm install
node server.js
```

The console prints two URLs with your LAN IP:

- **Phone:** open `https://<lan-ip>:3000/send` — accept the cert warning, tap start, allow the mic
- **PC:** open `https://<lan-ip>:3000/listen` — audio plays through the default output device

Route the browser tab's audio into apps expecting a mic input with a virtual
audio cable (e.g. VB-Audio) if needed.

## How it works

- `server.js` — HTTPS + Socket.IO signaling relay: tracks one broadcaster (the
  phone), any number of listeners, and forwards offers/answers/ICE candidates
- `public/send.html` — broadcaster page: captures mic, creates a peer connection
  per listener
- `public/listen.html` — listener page: receives the remote audio track and plays it
