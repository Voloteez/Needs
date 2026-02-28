# STT Provider Issues Analysis

## Potential Problems Identified

### 1. **Audio Shape Handling Issue (CRITICAL)**

**Location:** `stt_provider.py` line 165, 172, 208

**Problem:**
- Line 164: `sphn.read()` returns audio as numpy array (shape can vary)
- Line 165: Converts to tensor with `torch.from_numpy(audio).to(self.device)`
- Line 172 (librosa fallback): `librosa.load()` returns audio as `(audio_data, sr)` where `audio_data` is typically 1D `[samples]` for mono
- Line 208: Uses `audio[:, None]` which assumes audio is 1D `[samples]`

**Issue:**
- If `sphn.read()` returns 2D audio `[channels, samples]` or `[samples, channels]`, then `audio[:, None]` might create wrong shape
- If `librosa.load()` returns multi-channel audio, shape mismatch could occur
- The official implementation assumes `sphn.read()` returns 1D audio, but this might not always be true

**Expected shape:**
- After `audio[:, None]`, audio should be `[samples, 1]` (2D)
- But if original audio is `[channels, samples]`, then `audio[:, None]` becomes `[channels, samples, 1]` which is WRONG

**Fix needed:**
```python
# Ensure audio is 1D before adding channel dimension
if len(audio.shape) > 1:
    # If multi-channel, take first channel or convert to mono
    if audio.shape[0] < audio.shape[-1]:
        audio = audio[0]  # Take first channel
    else:
        audio = audio.mean(dim=0)  # Average to mono
# Now audio is 1D [samples]
audio = audio[:, None]  # Now becomes [samples, 1]
```

### 2. **Empty Transcription Problem**

**Location:** `stt_provider.py` line 227-240

**Problem:**
- Line 227: Extracts single token `text_tokens[0, 0, 0]`
- Line 228: Skips tokens if they're 0 or 3 (padding)
- Line 240: Decodes `text_tokens_clean` which might be empty
- Line 250: Returns `full_text.strip()` which could be empty string `""`

**Issue:**
- If no valid tokens are found, returns empty string
- Empty string gets passed to chatbot, which might cause issues
- No validation that transcription actually worked

**What happens:**
- Empty transcription → Empty chatbot query → Poor response or error
- User gets "INTERNAL SERVER ERROR" because system can't handle empty input

**Fix needed:**
```python
if not full_text or not full_text.strip():
    raise ValueError("Transcription resulted in empty text. Audio might be too short, silent, or format is unsupported.")
```

### 3. **Model Loading/Download Issues**

**Location:** `stt_provider.py` line 116

**Problem:**
- Line 116: `CheckpointInfo.from_hf_repo(self.model_name)` downloads model from HuggingFace
- If internet connection is down, model download fails
- If model is partially downloaded, loading might fail silently
- If HuggingFace is slow, initialization hangs for minutes

**Potential errors:**
- `ConnectionError`: No internet
- `HTTPError`: HuggingFace API down
- `OSError`: Disk full or permission denied
- `TimeoutError`: Download too slow

**Current error handling:**
- Line 100-107: Catches exception and raises RuntimeError with helpful message
- BUT: If model loads but is corrupted, might fail later during transcription

**Fix needed:**
- Better error messages for download failures
- Check disk space before downloading
- Validate model after loading

### 4. **Audio Format Conversion Issues**

**Location:** `stt_provider.py` line 163-182

**Problem:**
- Line 164: `sphn.read()` might fail for WebM/Opus formats
- Line 171: `librosa.load()` fallback, but librosa might also fail
- Line 172: `librosa.load()` with `sr=None, mono=True` - but what if audio is stereo?

**Issues:**
- Browser records in WebM/Opus format (see `voice_conversation_api.py` line 154-180)
- `pydub` converts to WAV before STT, but conversion might fail
- If conversion fails, raw WebM file goes to STT, which might not handle it

**Current flow:**
1. Browser uploads WebM/Opus audio
2. `voice_conversation_api.py` tries to convert with `pydub` (requires ffmpeg)
3. If conversion fails, sends original file to STT
4. STT tries `sphn.read()` → fails → tries `librosa.load()` → might fail → ERROR

**Fix needed:**
- Validate audio format before processing
- Ensure conversion happens BEFORE STT
- Better error messages about missing ffmpeg

### 5. **Device Mismatch Issues**

**Location:** `stt_provider.py` line 165, 173, 203, 208

**Problem:**
- Line 165: Audio moved to device with `.to(self.device)`
- Line 203: Silence chunks created on device
- Line 208: Chunks should all be on same device
- But if audio tensor shape is wrong, operations might fail silently or produce wrong results

**Potential issues:**
- If audio is on CPU but device is "cuda", operations might fail
- If audio shape is wrong, broadcasting might produce unexpected results
- If chunks have different devices, concatenation fails

### 6. **Language Parameter Not Used**

**Location:** `stt_provider.py` line 140-141

**Problem:**
- Function accepts `language: str = "en"` parameter
- But language is NEVER used in the transcription logic
- The model `kyutai/stt-1b-en_fr` supports both English and French
- But there's no way to tell the model which language to expect

**Issue:**
- Model might auto-detect language, but explicit language hint might improve accuracy
- For bilingual audio, model might get confused
- No validation that requested language is supported

**Fix needed:**
- Pass language information to model if supported
- Validate language against `get_available_languages()`
- At minimum, log which language was requested

### 7. **Memory Issues During Transcription**

**Location:** `stt_provider.py` line 236-240

**Problem:**
- Line 236: `torch.concat(text_tokens_accum, dim=-1)` concatenates ALL tokens
- Line 239: Filters tokens in memory
- For long audio files, `text_tokens_accum` list grows large
- All tokens kept in memory until end of transcription

**Issue:**
- Long audio files (several minutes) could use excessive memory
- No streaming/chunking of token processing
- Memory usage grows linearly with audio length

**Fix needed:**
- Process tokens in batches if audio is very long
- Consider memory limits for token accumulation

## Most Likely Causes of Current Failures

Based on the "INTERNAL SERVER ERROR" you're experiencing, the most likely issues are:

1. **Audio shape mismatch (HIGHEST PROBABILITY)** → `audio[:, None]` fails or produces wrong shape → Model encoding fails → Returns empty string → Chatbot gets empty query → Error
   - **Evidence**: Official code assumes 1D audio, but our code doesn't ensure this
   - **Impact**: Silent failure, returns empty string instead of error

2. **Empty transcription** → Empty string passed to chatbot → Chatbot can't handle it → Error
   - **Evidence**: Line 250 returns `full_text.strip()` which can be empty
   - **Impact**: System tries to process empty query, fails downstream

3. **Audio format not converted** → WebM file reaches STT → `sphn.read()` fails → `librosa.load()` might work but audio shape could be wrong → Error
   - **Evidence**: Conversion can fail silently (lines 174-180 in API), file passed to STT anyway
   - **Impact**: Wrong audio format causes processing to fail

4. **Model not loaded properly** → Model loads but is corrupted/incomplete → Transcription fails with cryptic error
   - **Evidence**: Model loading happens at init, but corruption might only show during transcription
   - **Impact**: Fails at runtime, not at startup

### Critical Flow Analysis

**What happens when you send audio:**
1. Browser uploads WebM/Opus audio → `voice_conversation_api.py`
2. API tries to convert with `pydub` (requires ffmpeg) → **May fail silently**
3. If conversion fails, original file sent to STT → **Wrong format**
4. STT: `sphn.read()` tries to read → **Fails for WebM**
5. STT: Falls back to `librosa.load(audio_path, sr=None, mono=True)` → **Should work, but...**
6. STT: `audio = torch.from_numpy(audio).to(self.device)` → Audio shape might be wrong
7. STT: `audio[:, None]` → **If audio is 2D, this creates wrong shape!**
8. STT: Model encoding → **Fails or produces garbage**
9. STT: Returns empty string or garbage → **No validation**
10. Chatbot: Gets empty/garbage input → **Fails or produces bad response**
11. TTS: Tries to synthesize bad response → **Might fail**
12. API: Returns error → **"INTERNAL SERVER ERROR"**

## Recommended Investigation Steps

1. **Add logging to see what's happening:**
   - Log audio shape after loading
   - Log audio format/extension
   - Log if transcription returns empty
   - Log exact error from transcription

2. **Test with known good audio:**
   - Use a simple WAV file to test STT directly
   - Verify model loads correctly
   - Verify transcription works on clean audio

3. **Check audio conversion:**
   - Verify ffmpeg is installed
   - Check if WebM→WAV conversion actually happens
   - Inspect converted WAV file format

4. **Add validation:**
   - Check audio file exists and is readable
   - Check audio is not empty
   - Check audio duration is reasonable
   - Check transcription result is not empty before passing to chatbot

