# Voice Bot System - Complete AI Voice Conversation System

A complete voice conversation system with Speech-to-Text (STT), intelligent chatbot (knowledge base + AI fallback), and Text-to-Speech (TTS) capabilities.

## Features

- **Multi-language STT**: Real-time speech transcription using Kyutai STT
- **Smart Chatbot**: Answers questions from knowledge base with AI fallback (Gemini/Llama)
- **Multi-language TTS**: Supports 17+ languages with smart routing (Kyutai, XTTS-v2, Piper)
- **Lazy Loading**: Models load on-demand to minimize memory usage
- **REST API**: Flask-based API for easy integration
- **Web Demo**: HTML/React demo interface for testing

## Quick Start

### Installation

```bash
# Install dependencies
pip install -r requirements.txt

# Set up environment variables (create .env file)
GEMINI_API_KEY=your_key_here  # Optional: For Gemini AI fallback
HF_TOKEN=your_token_here      # Optional: For Llama AI fallback
```

### Run the API Server

```bash
python voice_conversation_api.py
# Server runs on http://localhost:5002
```

### Test with Web Demo

Open `demo.html` in your browser, or access via the React app at `/voice-bot`.

## Architecture

```
Audio Input (WebM/WAV)
    ↓
[STT] Speech-to-Text (Kyutai)
    ↓
[Chatbot] Knowledge Base + AI Fallback
    ↓
[TTS] Text-to-Speech (Smart Routing)
    ↓
Audio Output (WAV/MP3)
```

## Components

### Core Files

- `voice_conversation.py` - Main conversation manager (STT → Chatbot → TTS)
- `stt_provider.py` - Speech-to-Text provider (Kyutai STT)
- `voice_provider.py` - Text-to-Speech providers (Kyutai, XTTS, Piper)
- `voice_conversation_api.py` - Flask API server
- `voice_api.py` - Simple TTS/STT API (without chatbot)

### Configuration

- `system_config.py` - Resource management, model cache, paths
- `.env` - Environment variables (API keys)

### Documentation

- `CRASH_ANALYSIS.md` - Analysis of memory issues and solutions
- `MEMORY_OPTIMIZATION.md` - Lazy loading implementation details
- `STT_ISSUES_ANALYSIS.md` - STT provider debugging guide
- `DEBUG_FINDINGS.md` - Recent fixes and improvements

## Memory Optimization

The system uses **lazy loading** to minimize memory usage:

- **Startup**: ~100-200MB (just Python/PyTorch)
- **First STT request**: +1GB (loads STT model)
- **First TTS request**: +1-3GB (loads TTS provider)

Total memory usage: ~2-4GB when active (vs 5-7GB with eager loading)

## Model Caching

Models are cached in `system/.cache/models/` by default. To use an external drive:

```bash
export MODEL_CACHE_ROOT=D:\models
```

## API Endpoints

### POST `/conversation-json`
Full conversation: STT → Chatbot → TTS

**Request:**
- `audio`: Audio file (WebM/WAV)
- `language`: Language code (optional, default: "en")

**Response:**
```json
{
  "text": "Transcribed text",
  "response": "Chatbot response",
  "audio_url": "/audio/response.wav"
}
```

### GET `/health`
Health check endpoint

### GET `/languages`
Get supported languages

## Troubleshooting

### "INTERNAL SERVER ERROR"
1. Check console output for `[DEBUG]` messages
2. Verify audio format (should be WAV, mono, 24kHz)
3. Check if models are loading correctly
4. Ensure ffmpeg is installed for audio conversion

### High Memory Usage
- Models use lazy loading, but once loaded they stay in memory
- Restart server to free memory
- Use CPU-only mode (set in `system_config.py`)

### Model Download Issues
- First run downloads models (~5GB total)
- Check internet connection
- Verify HuggingFace cache directory has space
- Models are cached after first download

### Audio Transcription Fails
- Ensure audio is not empty or too short
- Check audio format is supported (WAV preferred)
- Verify STT model loaded correctly
- Check debug logs for shape/format issues

## Development

### Running Tests

```bash
# Test STT directly
python -c "from stt_provider import STTManager; stt = STTManager(); print(stt.transcribe('test.wav'))"

# Test TTS directly
python -c "from voice_provider import SmartVoiceManager; tts = SmartVoiceManager(); audio = tts.synthesize('Hello', language='en'); open('output.wav', 'wb').write(audio)"
```

### Adding New TTS Providers

Extend `VoiceProvider` class in `voice_provider.py` and register in `SmartVoiceManager`.

### Adding New STT Providers

Extend `STTProvider` class in `stt_provider.py` and update `STTManager`.

## License

See individual component licenses in subdirectories.

## Support

For issues and questions, check the documentation files:
- `CRASH_ANALYSIS.md` - Memory issues
- `STT_ISSUES_ANALYSIS.md` - STT problems
- `DEBUG_FINDINGS.md` - Recent fixes
// update 45
