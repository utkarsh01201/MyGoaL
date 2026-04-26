# MyGoaL - Anonymous Real-Time Chat Platform

An anonymous real-time chatting platform with integrated AI assistance, rich interactive features, and a dynamic UI that responds to the chat's "vibe".

## 🎯 Features

- **Anonymous Chat System**: Connect randomly or join specific rooms.
- **Real-Time Messaging**: Powered by Socket.io with typing indicators.
- **AI Chat Integration**: Ask Gemini AI for help or generate icebreakers directly in the chat.
- **Vibe Meter**: Chat background colors dynamically shift based on sentiment (simulated via keywords).
- **Modern UI/UX**: Dark mode, glassmorphism, Framer Motion animations, and Tailwind CSS.
- **Tools Panel**: UI setup for Music, Games, GIFs, and Stickers.

## 📦 Tech Stack

- **Frontend**: React (Vite), Tailwind CSS, Framer Motion, Socket.io-client, React Router
- **Backend**: Node.js, Express, Socket.io, MongoDB, @google/genai

## 🚀 Setup Instructions

### 1. Backend Setup

1. Open a terminal and navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up Environment Variables:
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Open `.env` and fill in your keys:
     - `MONGODB_URI`: Get this from your MongoDB Atlas cluster.
     - `GEMINI_API_KEY`: Get this from Google AI Studio.
4. Start the backend server:
   ```bash
   npm run dev
   ```

### 2. Frontend Setup

1. Open a new terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open the displayed local URL (usually `http://localhost:5173`) in your browser.

## 🧩 Connecting Multiple Users

To test the application properly, open the frontend URL in multiple browser windows or incognito tabs. You can enter a custom "Room ID" in the dashboard to connect two tabs to the same room and test real-time messaging, typing indicators, and the Vibe meter!

## 🤖 Using the AI

- **Ask AI Mode**: Click the Sparkles (✨) button next to the chat input to toggle AI mode. Messages sent in this mode will be answered by Gemini AI.
- **Icebreakers**: If a chat is empty, click the "Generate Icebreaker" button to have the AI suggest a fun topic to talk about!
