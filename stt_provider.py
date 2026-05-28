"""
Speech-to-Text Provider - Kyutai STT integration
Supports real-time transcription with voice activity detection
"""
from abc import ABC, abstractmethod
from typing import Optional, Dict, List
import os
import sys
from pathlib import Path

# Audio processing imports - imported at module level for better error handling
# These will raise ImportError if not installed, which is caught in __init__
try:
    import torch
    import julius  # type: ignore
    import sphn  # type: ignore
    import moshi.models  # type: ignore
except ImportError:
    # Import errors will be caught when actually used in __init__
    torch = None  # type: ignore
    julius = None  # type: ignore
    sphn = None  # type: ignore
    moshi = None  # type: ignore


class STTProvider(ABC):
    """Base class for Speech-to-Text providers"""
    
    @abstractmethod
    def transcribe(self, audio_path: str, language: str = "en", **kwargs) -> str:
        """Transcribe audio file to text, returns text"""
        pass
    
    @abstractmethod
    def transcribe_streaming(self, audio_chunks, language: str = "en", **kwargs):
        """Transcribe audio chunks in real-time (generator)"""
        pass


class KyutaiSTTProvider(STTProvider):
    """
    Kyutai STT - Real-time speech-to-text with voice activity detection
    Quality: 10/10 | Cost: FREE (open-source, CC-BY-4.0)
    
    Features:
    - Real-time streaming transcription
    - Voice Activity Detection (VAD) - detects when user is speaking
    - Word-level timestamps
    - Supports English and French
    - 0.5 second delay (ultra-low latency)
    
    References:
    - Model: kyutai/stt-1b-en_fr on Hugging Face
    - Official: https://kyutai.org/next/stt
    - GitHub: https://github.com/kyutai-labs/delayed-streams-modeling
    """
    
    def __init__(self, model_name: str = "kyutai/stt-1b-en_fr",
                 use_gpu: bool = None, device: str = None, enable_vad: bool = True):
        """
        Initialize Kyutai STT
        
        Args:
            model_name: STT model name (default: stt-1b-en_fr)
            use_gpu: Whether to use GPU (faster, recommended)
            device: Specific device ("cuda", "cpu", "mps")
            enable_vad: Enable Voice Activity Detection (semantic VAD)
        """
        # Verify required dependencies are available (imported at module level)
        if torch is None or moshi is None:
            raise ImportError(
                "Install dependencies:\n"
                "  pip install moshi==0.2.11 torch\n"
                "  pip install librosa soundfile julius  # For audio processing"
            )
        
        # Load resource config (defaults to CPU to prevent crashes)
        if use_gpu is None:
            try:
                sys.path.insert(0, str(Path(__file__).parent.parent.parent))
                from system_config import RESOURCE_CONFIG
                use_gpu = RESOURCE_CONFIG.get("use_gpu", False)
            except ImportError:
                use_gpu = False  # Default to CPU
        
        # Auto-detect device
        if device is None:
            if use_gpu and torch.cuda.is_available():
                device = "cuda"
            elif hasattr(torch.backends, 'mps') and torch.backends.mps.is_available():
                device = "mps"
            else:
                device = "cpu"
                if use_gpu:
                    print("Warning: GPU requested but not available. Using CPU (slower).")
        
        self.device = device
        self.model_name = model_name
        self.enable_vad = enable_vad
        self.model = None
        self.mimi = None
        self.tokenizer = None
        self.lm_gen = None
        self._model_loaded = False
        
        # LAZY LOADING: Don't load model until first use (saves ~1GB RAM at startup)
        print(f"[INFO] Kyutai STT will load model on-demand (device: {device})")
        print("Note: Model will be downloaded on first use (one-time, ~500MB)")
    
    def _load_model(self):
        """Load Kyutai STT model"""
        # moshi.models and torch are imported at module level
        if moshi is None or torch is None:
            raise ImportError("moshi.models and torch must be installed")
        
        # Set HuggingFace cache to prevent re-downloading
        try:
            from system_config import RESOURCE_CONFIG
            hf_cache = RESOURCE_CONFIG.get("hf_cache_dir")
            if hf_cache:
                import os
                os.environ["HF_HOME"] = hf_cache
                os.environ["HF_HUB_CACHE"] = hf_cache
                os.environ["TRANSFORMERS_CACHE"] = hf_cache
        except ImportError:
            pass
        
        # Load model info
        info = moshi.models.loaders.CheckpointInfo.from_hf_repo(self.model_name)
        
        # Get components
        self.mimi = info.get_mimi(device=self.device)
        self.tokenizer = info.get_text_tokenizer()
        lm = info.get_moshi(
            device=self.device,
            dtype=torch.bfloat16 if self.device != "cpu" else torch.float32,
        )
        
        # Language model generator
        self.lm_gen = moshi.models.LMGen(lm, temp=0, temp_text=0.0)
        
        # Store config for later use
        self.stt_config = info.stt_config
        self.raw_config = info.raw_config
        
        self.model = {
            "info": info,
            "mimi": self.mimi,
            "tokenizer": self.tokenizer,
            "lm_gen": self.lm_gen
        }
    
    def _ensure_model_loaded(self):
        """Load model if not already loaded (lazy loading)"""
        if not self._model_loaded:
            print(f"[LOADING] Loading Kyutai STT model ({self.model_name})...")
            print(f"Device: {self.device}")
            print("Note: First run will download model (one-time, ~500MB)")
            try:
                self._load_model()
                self._model_loaded = True
                print(f"[OK] Kyutai STT loaded successfully on {self.device}")
            except Exception as e:
                raise RuntimeError(
                    f"Failed to load Kyutai STT: {e}\n"
                    "Make sure you have:\n"
                    "  1. Installed: pip install moshi==0.2.11 torch librosa soundfile julius\n"
                    "  2. GPU drivers (if using GPU): nvidia-smi\n"
                    "  3. Internet connection (for model download)"
                )
    
    def transcribe(self, audio_path: str, language: str = "en", 
                  return_timestamps: bool = False, **kwargs) -> str:
        """
        Transcribe audio file to text
        
        Args:
            audio_path: Path to audio file (WAV, MP3, etc.)
            language: Language code ("en" or "fr")
            return_timestamps: If True, returns dict with text and timestamps
        
        Returns:
            Transcribed text (or dict with text and timestamps if return_timestamps=True)
        """
        # Lazy load model on first use
        self._ensure_model_loaded()
        
        import math
        import itertools
        # torch, julius, sphn are imported at module level
        if torch is None or julius is None or sphn is None:
            raise ImportError(
                "Required audio processing libraries not installed:\n"
                "  pip install torch julius sphn librosa soundfile"
            )
        
        if not os.path.exists(audio_path):
            raise FileNotFoundError(f"Audio file not found: {audio_path}")
        
        # Load and resample audio
        try:
            audio, input_sample_rate = sphn.read(audio_path)
            audio = torch.from_numpy(audio).to(self.device)
            print(f"[DEBUG] Loaded audio with sphn: shape={audio.shape}, sr={input_sample_rate}")
        except Exception as e:
            # Try using librosa as fallback if sphn fails (for WebM/Opus support)
            print(f"Warning: sphn.read() failed: {e}")
            print("Trying librosa as fallback...")
            try:
                import librosa
                audio, input_sample_rate = librosa.load(audio_path, sr=None, mono=True)
                audio = torch.from_numpy(audio).to(self.device)
                print(f"[DEBUG] Loaded audio with librosa: shape={audio.shape}, sr={input_sample_rate}")
            except Exception as e2:
                raise RuntimeError(
                    f"Could not load audio file: {e}\n"
                    f"Fallback (librosa) also failed: {e2}\n"
                    f"Audio file: {audio_path}\n"
                    f"Supported formats: WAV, MP3, FLAC. For WebM/Opus, install ffmpeg:\n"
                    f"  Windows: Download from https://ffmpeg.org/download.html\n"
                    f"  Or: pip install ffmpeg-python"
                )
        
        # Ensure audio is 1D [samples] before processing
        # Both sphn and librosa (with mono=True) should return 1D, but handle edge cases
        if len(audio.shape) > 1:
            # If multi-channel, take first channel or convert to mono
            if audio.shape[0] < audio.shape[-1]:
                audio = audio[0]  # Take first channel if shape is [channels, samples]
            else:
                audio = audio.mean(dim=0) if len(audio.shape) == 2 else audio.squeeze()  # Average to mono or squeeze
            print(f"[DEBUG] Converted audio to 1D: new shape={audio.shape}")
        
        # Resample if needed
        if input_sample_rate != self.mimi.sample_rate:
            print(f"[DEBUG] Resampling from {input_sample_rate}Hz to {self.mimi.sample_rate}Hz")
            audio = julius.resample_frac(audio, input_sample_rate, self.mimi.sample_rate)
            print(f"[DEBUG] After resampling: shape={audio.shape}")
        
        # Pad audio to frame size
        if audio.shape[-1] % self.mimi.frame_size != 0:
            to_pad = self.mimi.frame_size - audio.shape[-1] % self.mimi.frame_size
            audio = torch.nn.functional.pad(audio, (0, to_pad))
            print(f"[DEBUG] Padded audio by {to_pad} samples: shape={audio.shape}")
        
        # Prepare chunks with silence padding
        audio_silence_prefix_seconds = self.stt_config.get(
            "audio_silence_prefix_seconds", 1.0
        )
        audio_delay_seconds = self.stt_config.get("audio_delay_seconds", 5.0)
        padding_token_id = self.raw_config.get("text_padding_token_id", 3)
        
        n_prefix_chunks = math.ceil(audio_silence_prefix_seconds * self.mimi.frame_rate)
        n_suffix_chunks = math.ceil(audio_delay_seconds * self.mimi.frame_rate)
        silence_chunk = torch.zeros(
            (1, 1, self.mimi.frame_size), dtype=torch.float32, device=self.device
        )
        
        # audio[:, None] converts 1D [samples] to 2D [samples, 1]
        # This matches the expected shape for torch.split
        audio_2d = audio[:, None]  # Shape: [samples, 1]
        print(f"[DEBUG] Audio shape before chunking: {audio_2d.shape}, frame_size={self.mimi.frame_size}")
        
        chunks = itertools.chain(
            itertools.repeat(silence_chunk, n_prefix_chunks),
            torch.split(audio_2d, self.mimi.frame_size, dim=-1),
            itertools.repeat(silence_chunk, n_suffix_chunks),
        )
        
        # Transcribe
        text_tokens_accum = []
        words = []
        
        with self.mimi.streaming(1), self.lm_gen.streaming(1):
            for audio_chunk in chunks:
                audio_tokens = self.mimi.encode(audio_chunk)
                
                if self.enable_vad:
                    text_tokens, vad_heads = self.lm_gen.step_with_extra_heads(audio_tokens)
                    # VAD detection (if needed for future use)
                else:
                    text_tokens = self.lm_gen.step(audio_tokens)
                
                # Decode token
                text_token = text_tokens[0, 0, 0].cpu().item()
                if text_token not in (0, 3):  # Skip padding tokens
                    piece = self.tokenizer.id_to_piece(text_token)
                    piece = piece.replace("▁", " ")
                    words.append(piece)
                
                text_tokens_accum.append(text_tokens)
        
        # Combine all tokens and decode
        utterance_tokens = torch.concat(text_tokens_accum, dim=-1)
        print(f"[DEBUG] Total tokens accumulated: {utterance_tokens.shape}")
        
        # Decode full text
        text_tokens_clean = utterance_tokens[utterance_tokens > padding_token_id]
        print(f"[DEBUG] Clean tokens (after removing padding): {len(text_tokens_clean)} tokens")
        
        if len(text_tokens_clean) == 0:
            raise ValueError(
                "Transcription resulted in empty text. Audio might be too short, silent, "
                "or format is unsupported. Please check audio file."
            )
        
        full_text = self.tokenizer.decode(text_tokens_clean.cpu().numpy().tolist())
        print(f"[DEBUG] Decoded text: '{full_text}' (length: {len(full_text)})")
        
        if not full_text or not full_text.strip():
            raise ValueError(
                "Transcription resulted in empty text. Audio might be too short, silent, "
                "or format is unsupported. Please check audio file."
            )
        
        if return_timestamps:
            # Calculate timestamps (simplified - for full implementation see stt_from_file_pytorch.py)
            return {
                "text": full_text,
                "words": words,
                "timestamps": None  # Could be implemented using tokens_to_timestamped_text
            }
        
        return full_text.strip()
    
    def transcribe_streaming(self, audio_chunks, language: str = "en", **kwargs):
        """
        Transcribe audio chunks in real-time (generator)
        
        Args:
            audio_chunks: Generator of audio chunks (numpy arrays or torch tensors)
            language: Language code ("en" or "fr")
        
        Yields:
            Dict with transcribed text segments
        """
        import torch
        
        # Initialize streaming
        with self.mimi.streaming(1), self.lm_gen.streaming(1):
            for audio_chunk in audio_chunks:
                # Convert to tensor if needed
                if not isinstance(audio_chunk, torch.Tensor):
                    audio_chunk = torch.from_numpy(audio_chunk).to(self.device)
                
                # Ensure correct shape
                if len(audio_chunk.shape) == 1:
                    audio_chunk = audio_chunk.unsqueeze(0).unsqueeze(0)
                
                # Encode and transcribe
                audio_tokens = self.mimi.encode(audio_chunk)
                
                if self.enable_vad:
                    text_tokens, vad_heads = self.lm_gen.step_with_extra_heads(audio_tokens)
                    vad_prob = vad_heads[2][0, 0, 0].cpu().item() if vad_heads else None
                else:
                    text_tokens = self.lm_gen.step(audio_tokens)
                    vad_prob = None
                
                # Decode token
                text_token = text_tokens[0, 0, 0].cpu().item()
                if text_token not in (0, 3):  # Skip padding tokens
                    piece = self.tokenizer.id_to_piece(text_token)
                    piece = piece.replace("▁", " ")
                    
                    yield {
                        "text": piece,
                        "is_complete": False,
                        "vad": vad_prob,
                        "speaking": vad_prob > 0.5 if vad_prob is not None else None
                    }
    
    def get_available_languages(self) -> List[str]:
        """Get supported languages"""
        if "en_fr" in self.model_name:
            return ["en", "fr"]
        elif "en" in self.model_name:
            return ["en"]
        return ["en", "fr"]  # Default
    
    def is_vad_available(self) -> bool:
        """Check if VAD is available and enabled"""
        return self.enable_vad and "1b" in self.model_name


class STTManager:
    """
    Manages Speech-to-Text provider
    """
    
    def __init__(self, provider_name: str = "kyutai", **provider_kwargs):
        """
        Initialize STT manager
        
        Args:
            provider_name: "kyutai" (currently only supported provider)
            **provider_kwargs: Provider-specific arguments
        """
        self.provider = None
        self._initialize_provider(provider_name, **provider_kwargs)
    
    def _initialize_provider(self, name: str, **kwargs):
        """Initialize STT provider"""
        if name == "kyutai":
            try:
                self.provider = KyutaiSTTProvider(**kwargs)
            except Exception as e:
                print(f"Warning: Could not initialize Kyutai STT: {e}")
                import traceback
                traceback.print_exc()
        else:
            raise ValueError(f"Unknown STT provider: {name}")
    
    def transcribe(self, audio_path: str, language: str = "en", **kwargs) -> str:
        """Transcribe audio file to text"""
        if not self.provider:
            raise ValueError("No STT provider initialized")
        return self.provider.transcribe(audio_path, language, **kwargs)
    
    def transcribe_streaming(self, audio_chunks, language: str = "en", **kwargs):
        """Transcribe audio chunks in real-time"""
        if not self.provider:
            raise ValueError("No STT provider initialized")
        return self.provider.transcribe_streaming(audio_chunks, language, **kwargs)


if __name__ == "__main__":
    # Test STT
    print("Testing Kyutai STT...")
    try:
        manager = STTManager("kyutai", use_gpu=False, enable_vad=True)
        print(f"Languages: {manager.provider.get_available_languages()}")
        print(f"VAD available: {manager.provider.is_vad_available()}")
        print("[OK] STT initialized successfully!")
    except Exception as e:
        print(f"[ERROR] Failed: {e}")


