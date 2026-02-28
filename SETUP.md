# Setup Guide - Voice Bot System

## Prerequisites

- Python 3.9 or higher
- pip (Python package manager)
- ffmpeg (for audio format conversion)
  - Windows: Download from https://ffmpeg.org/download.html
  - Or install via chocolatey: `choco install ffmpeg`

## Installation Steps

### 1. Install Python Dependencies

```bash
pip install -r requirements.txt
```

This will install:
- PyTorch (for AI models)
- Flask (for API server)
- Audio processing libraries (librosa, soundfile, pydub)
- TTS/STT libraries (moshi, coqui-tts)
- AI integration (google-generativeai for Gemini)

### 2. Set Up Environment Variables

Create a `.env` file in the repository root:

```bash
# Optional: For Gemini AI fallback
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: For Llama AI fallback (HuggingFace)
HF_TOKEN=your_huggingface_token_here
```

**Note:** The voice bot will work without these keys, but AI fallback will be disabled. You'll need at least one API key for AI-powered responses when the knowledge base doesn't have an answer.

### 3. (Optional) Configure Model Cache

By default, models are cached in `.cache/models/` directory. To use an external drive:

**Windows:**
```powershell
$env:MODEL_CACHE_ROOT = "D:\models"
```

**Linux/Mac:**
```bash
export MODEL_CACHE_ROOT=/path/to/models
```

### 4. Verify Installation

Test that everything works:

```bash
# Start the API server
python voice_conversation_api.py
```

You should see:
```
[INFO] STT will load on-demand to save memory at startup
[INFO] TTS providers will be loaded on-demand to save memory
[INFO] AI fallback enabled (provider: gemini)
 * Running on http://127.0.0.1:5002
```

### 5. Test the System

Open `demo.html` in your browser, or access the React demo at `http://localhost:5002/demo`.

Record some audio and see if it transcribes and responds correctly.

## Troubleshooting

### "ModuleNotFoundError: No module named 'X'"
- Run `pip install -r requirements.txt` again
- Some packages might need specific versions

### "ffmpeg not found" warning
- Install ffmpeg (see Prerequisites)
- The system will try to work without it, but audio conversion might fail

### Models keep re-downloading
- Check that `.cache/models/` directory exists and is writable
- Verify `MODEL_CACHE_ROOT` environment variable is set correctly

### High memory usage
- This is normal - models use 1-3GB RAM each
- The system uses lazy loading, so only active models are in memory
- Restart the server to free memory

### "INTERNAL SERVER ERROR"
- Check the console output for detailed error messages
- Verify API keys are set correctly in `.env`
- Ensure audio format is supported (WAV preferred)

## Next Steps

- Read `README.md` for full documentation
- Check `CRASH_ANALYSIS.md` if you experience memory issues
- See `STT_ISSUES_ANALYSIS.md` for STT troubleshooting
- Review `MEMORY_OPTIMIZATION.md` to understand lazy loading

