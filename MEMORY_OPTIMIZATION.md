# Memory Optimization - Lazy Loading Implementation

## Problem
- **Before**: All models loaded at startup (~4-7GB RAM)
  - Kyutai STT: ~500MB-1GB
  - Kyutai TTS: ~3GB
  - XTTS-v2: ~1.7GB
  - Total: ~5-6GB just to start the server

## Solution: Lazy Loading
- **After**: Models load only when actually needed
  - Startup: ~100-200MB (just Python/PyTorch overhead)
  - First STT request: Loads STT model (~500MB-1GB)
  - First TTS request: Loads only the needed TTS provider (~1-3GB)

## Changes Made

### 1. STT Lazy Loading (`stt_provider.py`)
- Removed model loading from `__init__`
- Added `_ensure_model_loaded()` method
- Model loads on first `transcribe()` call
- Saves ~1GB RAM at startup

### 2. TTS Lazy Loading (`voice_provider.py`)

#### KyutaiTTSProvider
- Removed model loading from `__init__`
- Added `_ensure_model_loaded()` method
- Model loads on first `synthesize()` call
- Saves ~3GB RAM at startup

#### CoquiXTTSProvider
- Removed model loading from `__init__`
- Added `_ensure_model_loaded()` method
- Model loads on first `synthesize()` call
- Saves ~1.7GB RAM at startup

#### SmartVoiceManager
- Already had lazy loading logic
- Updated `_get_provider_for_language()` to not check if providers are loaded
- Providers load automatically when `synthesize()` is called for that language

## Memory Usage Comparison

### Before (Eager Loading)
```
Startup: 5-6GB RAM
├── STT Model: 1GB
├── Kyutai TTS: 3GB
└── XTTS-v2: 1.7GB
```

### After (Lazy Loading)
```
Startup: 100-200MB RAM
├── Python/PyTorch: 100MB
└── (Models not loaded yet)

First STT Request: +1GB → Total: ~1.2GB
First TTS Request (English): +3GB → Total: ~4.2GB
```

## Model Caching

Models are still cached by HuggingFace, so:
- First run downloads models (one-time, ~5GB total)
- Subsequent runs use cached models (fast startup)
- No re-downloading unless cache is cleared

To clear cache: Delete `system/.cache/models/` directory

## Benefits

1. **Fast Startup**: Server starts in seconds instead of minutes
2. **Low Memory**: Only uses RAM for models you actually use
3. **Scalable**: Can handle multiple requests without loading all models
4. **Better for Development**: Quick restart cycles

## Testing

To verify lazy loading is working:
1. Start server - should see "[INFO] ... will load on-demand" messages
2. Check memory usage at startup - should be <500MB
3. Make first STT request - should see "[LOADING] Loading Kyutai STT model..."
4. Check memory usage after STT - should increase by ~1GB
5. Make first TTS request - should see "[LOADING] Loading TTS provider..."
6. Check memory usage after TTS - should increase by ~3GB


