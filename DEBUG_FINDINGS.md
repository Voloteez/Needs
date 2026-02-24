# Voice Bot Debug Findings

## Changes Made to Fix Import Issues

### 1. Fixed moshi.models.loaders import
- **Before**: `from moshi.models.loaders import CheckpointInfo`
- **After**: `import moshi.models` then use `moshi.models.loaders.CheckpointInfo`
- **Reason**: Matches official implementation pattern, more reliable

### 2. Fixed LMGen import
- **Before**: `from moshi.models import LMGen`
- **After**: Use `moshi.models.LMGen` directly
- **Reason**: Consistent with official code style

### 3. Fixed audio shape handling
- **Problem**: `audio[:, None]` assumes audio is 1D, but could be 2D from some loaders
- **Fix**: Added shape validation and conversion to ensure audio is 1D before processing
- **Impact**: Prevents shape mismatch errors that cause silent failures

### 4. Added empty transcription validation
- **Problem**: Empty transcriptions can slip through and cause downstream errors
- **Fix**: Added explicit checks for empty text after decoding
- **Impact**: Fails fast with clear error message instead of cryptic downstream error

### 5. Added debug logging
- Added `[DEBUG]` print statements at critical points:
  - Audio loading (shape, sample rate)
  - Audio shape after conversion
  - Resampling steps
  - Padding steps
  - Token accumulation
  - Text decoding

## What to Look For When Debugging

When you see "INTERNAL SERVER ERROR", check the console output for:

1. **Audio loading issues:**
   - `[DEBUG] Loaded audio with sphn: shape=...` - Should show 1D tensor
   - If shape is 2D or higher, that's a problem
   - If you see "Warning: sphn.read() failed", audio format might be unsupported

2. **Shape conversion:**
   - `[DEBUG] Converted audio to 1D: new shape=...` - Should be 1D [samples]
   - `[DEBUG] Audio shape before chunking: shape=...` - Should be [samples, 1]

3. **Token processing:**
   - `[DEBUG] Total tokens accumulated: ...` - Should have tokens
   - `[DEBUG] Clean tokens (after removing padding): X tokens` - If X is 0, transcription failed
   - `[DEBUG] Decoded text: '...'` - Should show actual text, not empty

4. **Error messages:**
   - "Transcription resulted in empty text" - Audio might be silent, too short, or wrong format
   - "Cannot process empty transcription" - Safety check in voice_conversation.py

## Common Failure Scenarios

### Scenario 1: Audio format not supported
- **Symptom**: "sphn.read() failed" then "librosa.load() also failed"
- **Cause**: WebM/Opus file not converted, or ffmpeg missing
- **Fix**: Ensure audio conversion happens in API layer before STT

### Scenario 2: Empty transcription
- **Symptom**: "Clean tokens: 0 tokens" or empty decoded text
- **Cause**: Audio too short, silent, or model couldn't process it
- **Fix**: Validate audio before processing, check audio duration

### Scenario 3: Shape mismatch
- **Symptom**: Error during chunking or encoding
- **Cause**: Audio tensor has wrong dimensions
- **Fix**: Already fixed with shape validation, but check debug logs

### Scenario 4: Model not loaded
- **Symptom**: Error during `self.mimi.encode()` or `self.lm_gen.step()`
- **Cause**: Model initialization failed but error wasn't caught
- **Fix**: Check initialization logs for model loading errors

## Next Steps for Investigation

1. **Run the voice bot and check console output:**
   - Look for `[DEBUG]` messages
   - Check where the process stops
   - Note any error messages

2. **Test with a known good audio file:**
   - Use a simple WAV file to test STT directly
   - Verify transcription works on clean audio
   - Compare behavior with browser-uploaded audio

3. **Check audio conversion:**
   - Verify ffmpeg is installed
   - Check if WebM→WAV conversion actually happens
   - Inspect converted file format

4. **Monitor memory usage:**
   - Check if models are loading correctly
   - Verify no memory exhaustion during transcription
   - Check CPU/GPU usage


