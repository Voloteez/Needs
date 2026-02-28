# Needs Repository - Complete Voice Bot System

This repository contains a complete, standalone voice conversation system with Speech-to-Text (STT), intelligent chatbot, and Text-to-Speech (TTS) capabilities.

## What's Included

### Core Voice Bot Components
- `voice_conversation.py` - Main conversation manager (orchestrates STT → Chatbot → TTS)
- `stt_provider.py` - Speech-to-Text provider using Kyutai STT
- `voice_provider.py` - Text-to-Speech providers (Kyutai, XTTS-v2, Piper)
- `voice_conversation_api.py` - Flask REST API server
- `voice_api.py` - Simple TTS/STT API (without chatbot)

### Supporting Components
- `responder/knowledge_base.py` - Knowledge base loader (for listing data)
- `responder/chatbot.py` - Basic chatbot responder
- `chatbot-answers/answer_manager.py` - Answer manager (for enhanced chatbot)

### Configuration
- `system_config.py` - Resource management, model caching, paths
- `requirements.txt` - Python dependencies
- `.env` - Environment variables (API keys) - create this file

### Documentation
- `README.md` - Main documentation
- `SETUP.md` - Installation and setup guide
- `CRASH_ANALYSIS.md` - Memory optimization analysis
- `MEMORY_OPTIMIZATION.md` - Lazy loading implementation details
- `STT_ISSUES_ANALYSIS.md` - STT debugging guide
- `DEBUG_FINDINGS.md` - Recent fixes and improvements

### Demo Files
- `demo.html` - Standalone HTML demo
- `demo_speak.py` - Python CLI demo
- `demo_voice_conversation.py` - Interactive Python demo

## Quick Start

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Set up environment:**
   Create `.env` file with API keys (optional):
   ```
   GEMINI_API_KEY=your_key_here
   HF_TOKEN=your_token_here
   ```

3. **Run the server:**
   ```bash
   python voice_conversation_api.py
   ```

4. **Test it:**
   Open `demo.html` in your browser or access `http://localhost:5002`

## Features

- ✅ Multi-language STT (English, French)
- ✅ Multi-language TTS (17+ languages with smart routing)
- ✅ Knowledge base integration (optional)
- ✅ AI fallback (Gemini/Llama)
- ✅ Lazy loading (low memory usage)
- ✅ REST API
- ✅ Web demo interface

## Memory Usage

- **Startup**: ~100-200MB (lazy loading)
- **Active (STT + TTS)**: ~2-4GB
- **All models loaded**: ~5-7GB (not recommended)

## Requirements

- Python 3.9+
- ffmpeg (for audio conversion)
- ~5GB disk space for models (first download)
- 4GB+ RAM recommended

## License

See individual component licenses. Most components are open source.

## Support

Check the documentation files for troubleshooting:
- Setup issues → `SETUP.md`
- Memory problems → `CRASH_ANALYSIS.md`
- STT issues → `STT_ISSUES_ANALYSIS.md`
- Recent changes → `DEBUG_FINDINGS.md`

