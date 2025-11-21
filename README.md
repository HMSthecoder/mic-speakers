# Mic Speakers - Low Latency Audio Streaming

A real-time audio streaming web application that allows a "Speaker" to broadcast audio to an "Audience" with low latency using WebRTC and Socket.io. This project mimics a virtual PA system where one person speaks and multiple users listen.

## Features

- **Real-time Audio Streaming**: High-quality, low-latency audio transfer using WebRTC.
- **Role Selection**: Users can join as a **Speaker** (broadcaster) or **Audience** (listener).
- **Live User Count**: Real-time updates on the number of connected users.
- **Visual Feedback**: Connection status and role indicators.

## Tech Stack

- **Frontend**: React.js
- **Backend**: Node.js, Express
- **Real-time Communication**: Socket.io (Signaling), WebRTC (Audio Stream)

## Prerequisites

- [Node.js](https://nodejs.org/) (v14 or higher)
- npm (Node Package Manager)

## Installation & Running

The project consists of a **client** (React app) and a **server** (Node.js app). You need to run both simultaneously.

### 1. Server Setup

Open a terminal and navigate to the `server` directory:

```bash
cd server
npm install
npm start
```

The server will start on `http://localhost:3001`.

### 2. Client Setup

Open a **new** terminal and navigate to the `client` directory:

```bash
cd client
npm install
npm start
```

The client will start on `http://localhost:3000`.

## App Walkthrough

### 1. Speaker View
The speaker controls the broadcast. When you join as a speaker, your microphone is activated.

![Speaker View](assets/speaker_view.png)

### 2. Audience View
The audience listens to the stream. Visualizers indicate audio activity.

![Audience View](assets/audience_view.png)

## Usage

1. Open `http://localhost:3000` in your browser.
2. **Speaker**: Open one tab and join as a "Speaker". Allow microphone access when prompted.
3. **Audience**: Open other tabs (or use different devices on the same network) and join as "Audience".
4. The audience should hear the audio from the speaker with minimal delay.

## Troubleshooting

- **Microphone Access**: Ensure you allow microphone permissions in the browser.
- **Network Issues**: If testing on multiple devices, ensure they are on the same network and update the `socket.io-client` connection URL in `client/src/App.js` (or equivalent) to your machine's local IP address instead of `localhost`.
