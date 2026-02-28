# Voice Bot Demo Interfaces

Two ways to test the voice bot:

## Option 1: Standalone HTML Demo (Quick Start)

Just open the HTML file in your browser - no build step needed!

1. **Start the API:**
   ```bash
   cd system/voice-bot
   python voice_conversation_api.py
   ```

2. **Open the demo:**
   - Double-click `demo.html` to open in your browser
   - Or right-click → Open with → Browser

3. **Use it:**
   - Click "Start Recording"
   - Speak your question
   - Click "Stop"
   - Bot responds with voice!

## Option 2: React Component (Integrated)

Integrates with your existing React app.

1. **Start the API:**
   ```bash
   cd system/voice-bot
   python voice_conversation_api.py
   ```

2. **Start your frontend:**
   ```bash
   npm run dev
   ```

3. **Navigate to:**
   ```
   http://localhost:5173/voice-bot
   ```
   (or whatever port Vite uses)

## API Endpoints

- `POST /conversation-json` - Full voice conversation (returns JSON with base64 audio)
- `POST /conversation-text` - Text-only response (no audio)
- `GET /health` - Check API status
- `GET /languages` - Get available languages

## Features

- ✅ Real-time audio recording
- ✅ Speech-to-text transcription
- ✅ Knowledge base lookup
- ✅ AI fallback (Gemini)
- ✅ Text-to-speech response
- ✅ Auto-play bot responses
- ✅ Conversation history
- ✅ Confidence scores

## Troubleshooting

**"Cannot connect to API"**
- Make sure `voice_conversation_api.py` is running
- Check it's on port 5002
- Check firewall isn't blocking it

**Microphone not working**
- Check browser permissions
- Try a different browser (Chrome recommended)
- Check system microphone settings

**Audio not playing**
- Check browser audio settings
- Some browsers block auto-play (click to play manually)


