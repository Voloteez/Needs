# Crash Analysis - Voice Bot System

## Root Cause: Eager Model Loading at Startup

The system crashes because **all AI models are loaded into memory immediately when the server starts**, even if they're never used.

### What Happens at Startup

When `voice_conversation_api.py` starts, it runs:

```python
conversation_manager = VoiceConversationManager(
    use_ai_fallback=True,
    ai_provider="gemini",
    auto_route_languages=True
)
```

This triggers a cascade of model loading:

1. **Knowledge Base** (voice_conversation.py line 88)
   - Loads all Airbnb listing data into memory
   - Size: Depends on data (could be 100MB-1GB+)

2. **STT Manager** (voice_conversation.py line 120)
   - Loads **Kyutai STT model** (~500MB-1GB in memory)
   - Model: `kyutai/stt-1b-en_fr`

3. **SmartVoiceManager** (voice_conversation.py line 126)
   - **Line 692**: Loads **Kyutai TTS model** (~500MB-1GB)
   - **Line 698**: Loads **XTTS-v2 model** (~1.7GB model file, ~2-3GB in RAM)
   - **Line 709**: Attempts to load **Piper TTS** (smaller, but still memory)
   
4. **AI Fallback** (voice_conversation.py line 111)
   - Initializes Gemini or Llama clients (minimal memory, but adds overhead)

### Total Memory Usage Estimate

**At minimum startup:**
- Kyutai STT: ~500MB-1GB
- Kyutai TTS: ~500MB-1GB  
- XTTS-v2: ~2-3GB
- Piper: ~50-100MB
- Knowledge Base: ~100MB-1GB
- Python/PyTorch overhead: ~500MB-1GB

**Total: ~4-7GB RAM just to start the server!**

This explains why your PC crashes - the system runs out of memory.

## Specific Problem Locations

### 1. SmartVoiceManager Eager Loading (voice_provider.py lines 690-711)

```python
# Initialize Kyutai (for English/French - best latency)
try:
    self.providers["kyutai"] = KyutaiTTSProvider(**provider_kwargs)  # LOADS MODEL
except Exception as e:
    print(f"Warning: Could not initialize Kyutai TTS: {e}")

# Initialize XTTS (for 17 languages - best free multi-language)
try:
    self.providers["xtts"] = CoquiXTTSProvider(**provider_kwargs)  # LOADS 1.7GB MODEL
except Exception as e:
    print(f"Warning: Could not initialize XTTS-v2: {e}")
```

**Problem**: Both models load immediately, even if you only use English (which only needs Kyutai).

### 2. STT Model Loading (stt_provider.py line 98)

```python
try:
    self._load_model()  # LOADS MODEL IMMEDIATELY
    print(f"[OK] Kyutai STT loaded successfully on {device}")
except Exception as e:
    raise RuntimeError(...)
```

**Problem**: STT model loads at initialization, not on first use.

### 3. XTTS Model Loading (voice_provider.py line 553)

```python
self.tts = TTS(model_name=model_name, gpu=(device != "cpu"))  # LOADS 1.7GB MODEL
```

**Problem**: XTTS loads the entire model into memory during `__init__`.

## Why This Causes Crashes

1. **Memory Exhaustion**: Windows crashes when RAM is exhausted
2. **Model Competition**: Multiple large models competing for memory
3. **No Lazy Loading**: Models load even if never used
4. **CPU Mode Inefficiency**: Running on CPU uses MORE memory than GPU (no VRAM)

## Recommended Solutions

### Solution 1: Lazy Loading (Best for Your Use Case)

Only load models when they're actually needed:

- Load STT model on first transcription request
- Load TTS models on first synthesis request (only the one needed for that language)
- Load knowledge base on first query (or keep it minimal)

**Memory savings**: From 4-7GB to ~500MB-1GB at startup

### Solution 2: Single Provider Mode

If you only need English, disable multi-language support:

- Only initialize Kyutai (no XTTS, no Piper)
- Load STT only when needed
- Skip unused providers

**Memory savings**: From 4-7GB to ~1-2GB

### Solution 3: Model Offloading

Keep models on disk and only load when needed:

- Don't keep models in memory between requests
- Unload models after a period of inactivity
- Use model caching libraries that support lazy loading

**Memory savings**: From 4-7GB to ~500MB-1GB (only active model in memory)

### Solution 4: Server Architecture (Future with RabbitMQ)

Split into microservices:
- STT service (loads STT model)
- TTS service (loads one TTS provider)
- Chatbot service (knowledge base)
- Message queue (RabbitMQ) between services

**Memory savings**: Each service uses 1-2GB, distributed across processes

## Immediate Fix Needed

The system needs **lazy loading** to prevent crashes:

1. **STT**: Load model on first `transcribe()` call
2. **TTS**: Load provider on first `synthesize()` call for that language
3. **SmartVoiceManager**: Don't initialize all providers, just prepare to load them

This is the safest fix that maintains functionality while preventing crashes.


