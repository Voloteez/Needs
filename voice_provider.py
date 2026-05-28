"""
Voice Provider - Multi-provider TTS system
Supports free and paid options, switch easily
"""
from abc import ABC, abstractmethod
from typing import Optional, BinaryIO
import os
import sys
from pathlib import Path


class VoiceProvider(ABC):
    """Base class for voice providers"""
    
    @abstractmethod
    def synthesize(self, text: str, voice_id: str = None, 
                  language: str = "en", **kwargs) -> bytes:
        """Synthesize speech from text, returns audio bytes"""
        pass
    
    @abstractmethod
    def get_available_voices(self) -> list:
        """Get list of available voice IDs"""
        pass


class PiperTTSProvider(VoiceProvider):
    """
    Piper TTS - Best free option, high quality
    Install: https://github.com/rhasspy/piper
    """
    
    def __init__(self, piper_path: str = None):
        """
        Initialize Piper TTS
        
        Args:
            piper_path: Path to piper binary (or ensure it's in PATH)
        """
        self.piper_path = piper_path or "piper"
        self.model_path = os.getenv("PIPER_MODEL_PATH", "models/en_US-lessac-medium")
    
    def synthesize(self, text: str, voice_id: str = None, 
                  language: str = "en", **kwargs) -> bytes:
        """Synthesize using Piper TTS"""
        import subprocess
        
        # Use voice_id or default
        model = voice_id or self.model_path
        
        # Run piper (returns WAV audio)
        result = subprocess.run(
            [self.piper_path, "--model", model, "--output_file", "-"],
            input=text,
            text=True,
            capture_output=True,
            check=True
        )
        
        return result.stdout.encode() if isinstance(result.stdout, str) else result.stdout
    
    def get_available_voices(self) -> list:
        """Get available Piper voices"""
        return [
            "en_US-lessac-medium",
            "en_US-lessac-high",
            "en_GB-alba-medium",
            # Add more as needed
        ]


class AzureTTSProvider(VoiceProvider):
    """
    Azure Cognitive Services TTS
    Cost: $4 per 1M characters (~$10-50/month)
    Quality: Excellent
    """
    
    def __init__(self, api_key: str = None, region: str = None):
        """
        Initialize Azure TTS
        
        Args:
            api_key: Azure API key
            region: Azure region (e.g., 'eastus')
        """
        self.api_key = api_key or os.getenv("AZURE_TTS_KEY")
        self.region = region or os.getenv("AZURE_TTS_REGION", "eastus")
        self.endpoint = f"https://{self.region}.tts.speech.microsoft.com/cognitiveservices/v1"
    
    def synthesize(self, text: str, voice_id: str = "en-US-JennyNeural",
                  language: str = "en-US", **kwargs) -> bytes:
        """Synthesize using Azure TTS"""
        import requests
        
        headers = {
            "Ocp-Apim-Subscription-Key": self.api_key,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3"
        }
        
        ssml = f"""
        <speak version='1.0' xml:lang='{language}'>
            <voice xml:lang='{language}' name='{voice_id}'>
                {text}
            </voice>
        </speak>
        """
        
        response = requests.post(self.endpoint, headers=headers, data=ssml)
        response.raise_for_status()
        
        return response.content
    
    def get_available_voices(self) -> list:
        """Get available Azure voices"""
        return [
            "en-US-JennyNeural",  # Natural female
            "en-US-GuyNeural",    # Natural male
            "en-US-AriaNeural",   # Natural female
            "en-US-DavisNeural",  # Natural male
        ]


class GoogleTTSProvider(VoiceProvider):
    """
    Google Cloud TTS
    Cost: $4 per 1M characters (~$10-50/month)
    Quality: Excellent
    """
    
    def __init__(self, credentials_path: str = None):
        """
        Initialize Google TTS
        
        Args:
            credentials_path: Path to service account JSON
        """
        self.credentials_path = credentials_path or os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
    
    def synthesize(self, text: str, voice_id: str = "en-US-Wavenet-D",
                  language: str = "en-US", **kwargs) -> bytes:
        """Synthesize using Google TTS"""
        try:
            from google.cloud import texttospeech
        except ImportError:
            raise ImportError("Install: pip install google-cloud-texttospeech")
        
        client = texttospeech.TextToSpeechClient()
        
        synthesis_input = texttospeech.SynthesisInput(text=text)
        voice = texttospeech.VoiceSelectionParams(
            language_code=language,
            name=voice_id
        )
        audio_config = texttospeech.AudioConfig(
            audio_encoding=texttospeech.AudioEncoding.MP3
        )
        
        response = client.synthesize_speech(
            input=synthesis_input,
            voice=voice,
            audio_config=audio_config
        )
        
        return response.audio_content
    
    def get_available_voices(self) -> list:
        """Get available Google voices"""
        return [
            "en-US-Wavenet-D",  # Male
            "en-US-Wavenet-F",  # Female
            "en-US-Neural2-D",  # Newer neural male
            "en-US-Neural2-F",  # Newer neural female
        ]


class OpenAITTSProvider(VoiceProvider):
    """
    OpenAI TTS (NEW - Very Good!)
    Cost: $15 per 1M characters (~$20-100/month)
    Quality: Excellent, very natural
    """
    
    def __init__(self, api_key: str = None):
        """
        Initialize OpenAI TTS
        
        Args:
            api_key: OpenAI API key
        """
        try:
            from openai import OpenAI
        except ImportError:
            raise ImportError("Install: pip install openai")
        
        self.client = OpenAI(api_key=api_key or os.getenv("OPENAI_API_KEY"))
    
    def synthesize(self, text: str, voice_id: str = "alloy",
                  language: str = "en", **kwargs) -> bytes:
        """Synthesize using OpenAI TTS"""
        response = self.client.audio.speech.create(
            model="tts-1",  # or "tts-1-hd" for better quality
            voice=voice_id,
            input=text
        )
        
        # OpenAI returns streaming response
        audio_data = b""
        for chunk in response.iter_bytes():
            audio_data += chunk
        
        return audio_data
    
    def get_available_voices(self) -> list:
        """Get available OpenAI voices"""
        return [
            "alloy",    # Neutral
            "echo",     # Male
            "fable",    # British
            "onyx",     # Male
            "nova",     # Female
            "shimmer",  # Female
        ]


class KyutaiTTSProvider(VoiceProvider):
    """
    Kyutai TTS - Ultra-low latency, real-time streaming TTS
    Quality: 10/10 | Cost: FREE (open-source, CC-BY-4.0)
    
    Features:
    - 220ms latency (best-in-class for real-time)
    - Text streaming (can start before full text is available)
    - Voice cloning from 10-second audio sample
    - Supports English and French
    - Production-ready Rust server included
    - Word-level timestamps
    
    References:
    - Model: kyutai/tts-1.6b-en_fr on Hugging Face
    - Official: https://kyutai.org/tts
    - GitHub: https://github.com/kyutai-labs/unmute
    """
    
    def __init__(self, server_url: str = None, use_huggingface: bool = True,
                 use_gpu: bool = None, device: str = None):
        """
        Initialize Kyutai TTS
        
        Args:
            server_url: URL to Kyutai TTS Rust server (if running separately)
                       If None, will try to use Python/Hugging Face directly
            use_huggingface: Try to use Hugging Face transformers if server not available
            use_gpu: Whether to use GPU (faster, recommended)
            device: Specific device ("cuda", "cpu", "mps")
        """
        self.server_url = server_url or os.getenv("KYUTAI_TTS_SERVER_URL")
        self.use_huggingface = use_huggingface
        
        # Load resource config (defaults to CPU to prevent crashes)
        if use_gpu is None:
            try:
                sys.path.insert(0, str(Path(__file__).parent.parent.parent))
                from system_config import RESOURCE_CONFIG
                use_gpu = RESOURCE_CONFIG.get("use_gpu", False)
            except ImportError:
                use_gpu = False  # Default to CPU
        
        self.use_gpu = use_gpu
        self.device = device
        self.model = None
        self.processor = None
        
        # Try server first (most reliable for production)
        if self.server_url:
            print(f"Using Kyutai TTS server at: {self.server_url}")
            self.mode = "server"
            return
        
        # Try Python implementation (moshi package or cloned repo)
        if use_huggingface:
            try:
                self._load_python_model(device)
                self.mode = "python"
                return
            except ImportError as e:
                print(f"Warning: Could not import moshi package: {e}")
            except Exception as e:
                print(f"Warning: Could not load Kyutai TTS: {e}")
        
        # Fallback: provide instructions
        repo_path = os.path.join(os.path.dirname(__file__), "delayed-streams-modeling")
        if os.path.exists(repo_path):
            raise RuntimeError(
                f"Kyutai TTS repository found at {repo_path}, but could not initialize.\n"
                "Make sure you've installed dependencies:\n"
                "  cd delayed-streams-modeling\n"
                "  pip install -r requirements.txt\n"
                "\nOr try:\n"
                "  pip install moshi"
            )
        else:
            raise RuntimeError(
                "Kyutai TTS not available. Install:\n"
                "  pip install moshi\n"
                "\nOr clone repository:\n"
                "  cd system/voice-bot\n"
                "  git clone https://github.com/kyutai-labs/delayed-streams-modeling.git"
            )
    
    def _load_python_model(self, device: str = None):
        """Load Kyutai TTS model using the moshi package"""
        try:
            from moshi.models.loaders import CheckpointInfo
            from moshi.models.tts import DEFAULT_DSM_TTS_REPO, TTSModel
            import torch
        except ImportError:
            raise ImportError(
                "Install dependencies:\n"
                "  pip install moshi==0.2.11 torch sphn\n"
                "\nOr clone repo:\n"
                "  git clone https://github.com/kyutai-labs/delayed-streams-modeling.git"
            )
        
        # Auto-detect device
        if device is None:
            if self.use_gpu and torch.cuda.is_available():
                device = "cuda"
            elif hasattr(torch.backends, 'mps') and torch.backends.mps.is_available():
                device = "mps"
            else:
                device = "cpu"
                if self.use_gpu:
                    print("Warning: GPU requested but not available. Using CPU (slower).")
        
        self.device = device
        self._model_loaded = False
        self.model = None
        self.default_voice_repo = None
        
        # LAZY LOADING: Don't load model until first synthesize() call
        print(f"[INFO] Kyutai TTS will load model on-demand (device: {device})")
        print("Note: Model will be downloaded on first use (one-time, ~3GB)")
    
    def _ensure_model_loaded(self):
        """Load model if not already loaded (lazy loading)"""
        if not self._model_loaded:
            print(f"[LOADING] Loading Kyutai TTS model (device: {self.device})...")
            print("Note: First run will download ~3GB model (one-time)")
            try:
                # Load model using moshi's API (based on tts_pytorch.py)
                checkpoint_info = CheckpointInfo.from_hf_repo(DEFAULT_DSM_TTS_REPO)
                self.model = TTSModel.from_checkpoint_info(
                    checkpoint_info, n_q=32, temp=0.6, device=self.device
                )
                self.default_voice_repo = DEFAULT_DSM_TTS_REPO.replace("tts", "tts-voices")
                self._model_loaded = True
                print(f"[OK] Kyutai TTS model loaded successfully on {self.device}")
            except Exception as e:
                raise RuntimeError(f"Failed to load Kyutai TTS model: {e}")
    
    def synthesize(self, text: str, voice_id: str = None,
                  language: str = "en", **kwargs) -> bytes:
        """
        Synthesize speech using Kyutai TTS
        
        Args:
            text: Text to synthesize
            voice_id: Path to 10-second reference audio for voice cloning, or voice name
            language: Language code ("en" or "fr")
        
        Returns:
            Audio bytes (WAV format)
        """
        # Lazy load model on first use
        self._ensure_model_loaded()
        
        import tempfile
        import io
        
        if language not in ["en", "fr"]:
            print(f"Warning: Language '{language}' not supported. Kyutai TTS supports 'en' and 'fr' only.")
            language = "en"
        
        if self.mode == "server":
            return self._synthesize_via_server(text, voice_id, language)
        elif self.mode == "python":
            return self._synthesize_via_python(text, voice_id, language)
        else:
            raise RuntimeError("Kyutai TTS not properly initialized")
    
    def _synthesize_via_server(self, text: str, voice_id: str, language: str) -> bytes:
        """Synthesize using Kyutai TTS Rust server (HTTP API)"""
        import requests
        
        # Check if server supports streaming or batch endpoint
        # This is a placeholder - adjust based on actual API
        endpoint = f"{self.server_url}/synthesize"
        
        payload = {
            "text": text,
            "language": language,
            "voice": voice_id or "default"
        }
        
        # If voice_id is a file path, we might need to upload it first
        if voice_id and os.path.exists(voice_id):
            # Upload reference audio for voice cloning
            files = {"reference_audio": open(voice_id, "rb")}
            response = requests.post(endpoint, json=payload, files=files)
            files["reference_audio"].close()
        else:
            response = requests.post(endpoint, json=payload)
        
        response.raise_for_status()
        return response.content
    
    def _synthesize_via_python(self, text: str, voice_id: str, language: str) -> bytes:
        """Synthesize using moshi package (Kyutai's official Python package)"""
        import tempfile
        import torch
        import numpy as np
        import sphn
        
        # Create temporary output file
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as audio_file:
            audio_output = audio_file.name
        
        try:
            # Prepare script entries (based on tts_pytorch.py)
            entries = self.model.prepare_script([text], padding_between=1)
            
            # Get voice path
            if voice_id and os.path.exists(voice_id):
                voice_path = voice_id
            elif voice_id:
                # Try to get voice from voice repo
                voice_path = self.model.get_voice_path(voice_id)
            else:
                # Use default voice
                default_voice = "expresso/ex03-ex01_happy_001_channel1_334s.wav"
                voice_path = self.model.get_voice_path(default_voice)
            
            # Create condition attributes (CFG coef for training with CFG distillation)
            condition_attributes = self.model.make_condition_attributes(
                [voice_path], cfg_coef=2.0
            )
            
            # Generate speech
            print(f"Generating speech...", end="", flush=True)
            result = self.model.generate([entries], [condition_attributes])
            
            # Decode frames to audio
            with self.model.mimi.streaming(1), torch.no_grad():
                pcms = []
                for frame in result.frames[self.model.delay_steps:]:
                    pcm = self.model.mimi.decode(frame[:, 1:, :]).cpu().numpy()
                    pcms.append(np.clip(pcm[0, 0], -1, 1))
                pcm = np.concatenate(pcms, axis=-1)
            
            # Write WAV file
            sphn.write_wav(audio_output, pcm, self.model.mimi.sample_rate)
            
            # Read audio bytes
            with open(audio_output, "rb") as f:
                audio_data = f.read()
            
            print(" [OK]")
            return audio_data
            
        except Exception as e:
            print(f" [ERROR]")
            raise RuntimeError(f"Failed to synthesize speech: {e}")
        finally:
            # Clean up temp file
            try:
                os.unlink(audio_output)
            except:
                pass
    
    def get_available_voices(self) -> list:
        """
        Get available Kyutai voices
        
        Note: Kyutai uses voice cloning, so available voices are either:
        - Pre-defined voices from the voice repository
        - Custom voices via reference audio files
        """
        # Common voices from Kyutai's voice repository
        return [
            "default",
            "show_host_us_m",
            "calming_us_f",
            "narrative_us_f",
            # Add more as needed
            # You can also use paths to reference audio files
        ]
    
    def is_gpu_available(self) -> bool:
        """Check if GPU is available and being used"""
        return self.device and self.device != "cpu"


class CoquiXTTSProvider(VoiceProvider):
    """
    Coqui XTTS-v2 - Best free multi-language option with voice cloning
    Quality: 9/10 | Cost: FREE (requires GPU for best performance)
    
    Features:
    - Multi-language support (17 languages)
    - Voice cloning from reference audio (5-30 seconds)
    - High-quality, natural speech
    - Free and open-source
    
    Supported Languages:
    en, es, fr, de, it, pt, pl, tr, ru, nl, cs, ar, zh-cn, ja, hu, ko, hi
    """
    
    def __init__(self, model_name: str = "tts_models/multilingual/multi-dataset/xtts_v2",
                 use_gpu: bool = True, device: str = None):
        """
        Initialize Coqui XTTS-v2
        
        Args:
            model_name: XTTS model name (default: xtts_v2)
            use_gpu: Whether to use GPU (faster, recommended)
            device: Specific device ("cuda", "cpu", "mps")
        """
        try:
            from TTS.api import TTS
            import torch
        except ImportError:
            raise ImportError(
                "Install Coqui TTS:\n"
                "  pip install coqui-tts\n"
                "  # PyTorch is included automatically, GPU support depends on your system"
            )
        
        # Auto-detect device if not specified
        if device is None:
            if use_gpu and torch.cuda.is_available():
                device = "cuda"
            elif hasattr(torch.backends, 'mps') and torch.backends.mps.is_available():
                device = "mps"  # Apple Silicon
            else:
                device = "cpu"
                if use_gpu:
                    print("Warning: GPU requested but not available. Using CPU (slower).")
        
        # Set HuggingFace/cache directories to prevent re-downloading
        try:
            from system_config import RESOURCE_CONFIG
            hf_cache = RESOURCE_CONFIG.get("hf_cache_dir")
            if hf_cache:
                os.environ["HF_HOME"] = hf_cache
                os.environ["HF_HUB_CACHE"] = hf_cache
                os.environ["TRANSFORMERS_CACHE"] = hf_cache
                # Coqui TTS uses its own cache
                os.environ["COQUI_TTS_CACHE"] = str(Path(hf_cache).parent / "coqui")
        except ImportError:
            pass
        
        self.device = device
        self.model_name = model_name
        self._model_loaded = False
        self.tts = None
        
        # LAZY LOADING: Don't load model until first synthesize() call
        print(f"[INFO] XTTS-v2 will load model on-demand (device: {device})")
        print("Note: Model will be downloaded on first use (one-time, ~1.7GB)")
        
        # Supported languages
        self.supported_languages = [
            "en", "es", "fr", "de", "it", "pt", "pl", "tr", "ru",
            "nl", "cs", "ar", "zh-cn", "ja", "hu", "ko", "hi"
        ]
    
    def _ensure_model_loaded(self):
        """Load model if not already loaded (lazy loading)"""
        if not self._model_loaded:
            print(f"[LOADING] Loading XTTS-v2 model (device: {self.device})...")
            print("Note: First run will download ~1.7GB model (one-time)")
            # Accept Coqui TOS non-interactively
            os.environ["COQUI_TOS_AGREED"] = "1"
            try:
                self.tts = TTS(model_name=self.model_name, gpu=(self.device != "cpu"))
                self._model_loaded = True
                print(f"[OK] XTTS-v2 loaded successfully on {self.device}")
            except Exception as e:
                raise RuntimeError(f"Failed to load XTTS-v2 model: {e}")
    
    def synthesize(self, text: str, voice_id: str = None,
                  language: str = "en", **kwargs) -> bytes:
        """
        Synthesize speech using Coqui XTTS-v2
        
        Args:
            text: Text to synthesize
            voice_id: Path to reference audio for voice cloning, or None for default voice
            language: Language code (en, es, fr, etc.)
        
        Returns:
            Audio bytes (WAV format)
        """
        # Lazy load model on first use
        self._ensure_model_loaded()
        
        import tempfile
        
        if language not in self.supported_languages:
            print(f"Warning: Language '{language}' may not be supported. Using 'en'.")
            language = "en"
        
        # Create temporary file for output
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp_file:
            output_path = tmp_file.name
        
        try:
            # XTTS can clone voices if voice_id is a reference audio path
            if voice_id and os.path.exists(voice_id):
                # Voice cloning mode - use reference audio
                if not voice_id.lower().endswith(('.wav', '.mp3', '.flac', '.ogg')):
                    raise ValueError(f"Reference audio must be audio file: {voice_id}")
                
                self.tts.tts_to_file(
                    text=text,
                    file_path=output_path,
                    speaker_wav=voice_id,
                    language=language
                )
            else:
                # XTTS-v2 requires a speaker_wav - it's a voice cloning model
                # Check for default speaker file
                default_speaker = os.path.join(os.path.dirname(__file__), "default_speaker.wav")
                if os.path.exists(default_speaker):
                    speaker_wav = default_speaker
                else:
                    raise ValueError(
                        "XTTS-v2 requires a speaker sample file.\n"
                        "SOLUTION: Create ONE file called 'default_speaker.wav' in the voice directory.\n"
                        "  - Record 5-30 seconds of clear speech (any language works for all languages)\n"
                        "  - Save as: airbnb-scraper-system/voice/default_speaker.wav\n"
                        "  - This ONE file will be reused for ALL synthesis (all languages)\n"
                        "Alternatively, provide voice_id='path/to/speaker.wav' in each call."
                    )
                
                # Use the default speaker file (same file for all languages)
                self.tts.tts_to_file(
                    text=text,
                    file_path=output_path,
                    speaker_wav=speaker_wav,
                    language=language
                )
            
            # Read generated audio
            with open(output_path, "rb") as f:
                audio_data = f.read()
            
            return audio_data
            
        finally:
            # Clean up temporary file
            try:
                os.unlink(output_path)
            except:
                pass
    
    def get_available_voices(self) -> list:
        """
        Get available XTTS voices
        
        Note: XTTS uses voice cloning, so "available" voices are reference audio files
        """
        return [
            "default",  # Default voice (requires default_speaker.wav)
            # You can add paths to reference audio files here
        ]
    
    def get_available_languages(self) -> list:
        """Get supported languages"""
        return self.supported_languages
    
    def is_gpu_available(self) -> bool:
        """Check if GPU is available and being used"""
        return self.device != "cpu"


class SmartVoiceManager:
    """
    Smart Voice Manager - Automatically selects best provider based on language
    
    Language routing:
    - English/French: Kyutai (best quality, ultra-low latency: 220ms)
    - 17 languages: XTTS-v2 (free, good quality: 500-1000ms)
      (Spanish, German, Italian, Portuguese, Polish, Turkish, Russian, Dutch, Czech, Arabic, Chinese, Japanese, Hungarian, Korean, Hindi)
    - Beyond 17: Falls back to Piper (40+ languages) or Cloud providers
    """
    
    def __init__(self, fallback_provider: str = "piper", auto_route: bool = True, **provider_kwargs):
        """
        Initialize smart voice manager
        
        Args:
            fallback_provider: Provider to use for languages beyond XTTS (default: "xtts" for 17 languages)
            auto_route: If True, automatically selects provider based on language
            **provider_kwargs: Provider-specific arguments
        """
        self.providers = {}
        self.current_provider = None
        self.fallback_provider_name = fallback_provider
        self.auto_route = auto_route
        self._provider_kwargs = provider_kwargs
        
        # LAZY LOADING: Don't load providers until actually needed
        # This saves ~5GB RAM at startup (only load when synthesize() is called)
        # Only initialize lightweight providers that don't need models
        print("[INFO] TTS providers will be loaded on-demand to save memory")
        
        # Set default provider name (not instance yet)
        self.current_provider = "kyutai"  # Default, will load when needed
    
    def _initialize_provider(self, name: str, **kwargs):
        """Initialize a voice provider"""
        if name == "piper":
            try:
                # Piper doesn't need use_gpu parameter
                piper_kwargs = {k: v for k, v in kwargs.items() if k != 'use_gpu'}
                self.providers["piper"] = PiperTTSProvider(**piper_kwargs)
            except Exception as e:
                print(f"Warning: Could not initialize Piper TTS: {e}")
        
        elif name == "azure":
            try:
                self.providers["azure"] = AzureTTSProvider(**kwargs)
            except Exception as e:
                print(f"Warning: Could not initialize Azure TTS: {e}")
        
        elif name == "google":
            try:
                self.providers["google"] = GoogleTTSProvider(**kwargs)
            except Exception as e:
                print(f"Warning: Could not initialize Google TTS: {e}")
        
        elif name == "openai":
            try:
                self.providers["openai"] = OpenAITTSProvider(**kwargs)
            except Exception as e:
                print(f"Warning: Could not initialize OpenAI TTS: {e}")
        
        elif name == "xtts" or name == "coqui":
            try:
                self.providers["xtts"] = CoquiXTTSProvider(**kwargs)
                if self.current_provider is None:
                    self.current_provider = "xtts"
            except Exception as e:
                print(f"Warning: Could not initialize XTTS-v2: {e}")
                import traceback
                traceback.print_exc()
        
        elif name == "murf":
            try:
                self.providers["xtts"] = CoquiXTTSProvider(**kwargs)
            except Exception as e:
                print(f"Warning: Could not initialize XTTS-v2: {e}")
                import traceback
                traceback.print_exc()
        
        elif name == "murf":
            try:
                from MurfTTSProvider import MurfTTSProvider
                self.providers["murf"] = MurfTTSProvider(**kwargs)
            except Exception as e:
                print(f"Warning: Could not initialize Murf TTS: {e}")
        
        elif name == "audixa":
            try:
                from MurfTTSProvider import AudixaTTSProvider
                self.providers["audixa"] = AudixaTTSProvider(**kwargs)
            except Exception as e:
                print(f"Warning: Could not initialize Audixa TTS: {e}")
    
    def _get_provider_for_language(self, language: str) -> str:
        """Get the best provider for a given language"""
        if not self.auto_route:
            # Return default if no provider loaded yet
            return self.current_provider if self.current_provider else "kyutai"
        
        lang_lower = language.lower()
        
        # Kyutai supports English and French (best latency: 220ms)
        if lang_lower in ["en", "fr", "english", "french"]:
            return "kyutai"  # Don't check if loaded - lazy load it
        
        # XTTS supports 17 languages (free, good quality)
        xtts_languages = ["es", "de", "it", "pt", "pl", "tr", "ru", "nl", "cs", "ar", "zh-cn", "ja", "hu", "ko", "hi",
                          "spanish", "german", "italian", "portuguese", "polish", "turkish", "russian", "dutch",
                          "czech", "arabic", "chinese", "japanese", "hungarian", "korean", "hindi"]
        
        if lang_lower in xtts_languages or lang_lower in [l for l in xtts_languages if l in lang_lower]:
            if "xtts" in self.providers:
                return "xtts"
        
        # Use XTTS for its 17 languages (excluding EN/FR which go to Kyutai)
        xtts_languages = ["es", "de", "it", "pt", "pl", "tr", "ru", "nl", "cs", "ar", "zh-cn", "ja", "hu", "ko", "hi",
                          "spanish", "german", "italian", "portuguese", "polish", "turkish", "russian", "dutch",
                          "czech", "arabic", "chinese", "japanese", "hungarian", "korean", "hindi"]
        
        if lang_lower in xtts_languages or lang_lower in [l for l in xtts_languages if l in lang_lower]:
            return "xtts"  # Don't check if loaded - lazy load it
        
        # For languages beyond XTTS's 17, try Piper (40+ languages)
        if self.fallback_provider_name == "piper":
            return "piper"
        
        # Use specified fallback provider
        if self.fallback_provider_name:
            return self.fallback_provider_name
        
        # Default to XTTS as last resort (supports more languages)
        return "xtts"
    
    def synthesize(self, text: str, voice_id: str = None, 
                  language: str = "en") -> bytes:
        """Synthesize speech using appropriate provider for language"""
        # Auto-select provider based on language
        provider_name = self._get_provider_for_language(language)
        
        # LAZY LOADING: Load provider only when needed
        if provider_name not in self.providers:
            print(f"[LOADING] Loading TTS provider '{provider_name}' on-demand...")
            self._initialize_provider(provider_name, **self._provider_kwargs)
            if provider_name not in self.providers:
                raise ValueError(f"Failed to load provider '{provider_name}' for language '{language}'")
        
        provider = self.providers[provider_name]
        return provider.synthesize(text, voice_id, language)
    
    def get_available_voices(self) -> list:
        """Get voices for current provider"""
        if not self.current_provider:
            return []
        
        provider = self.providers[self.current_provider]
        return provider.get_available_voices()
    
    def get_supported_languages(self) -> dict:
        """Get supported languages for each provider"""
        return {
            "kyutai": ["en", "fr"],  # 2 languages, ultra-fast (220ms)
            "xtts": ["en", "es", "fr", "de", "it", "pt", "pl", "tr", "ru", "nl", "cs", "ar", "zh-cn", "ja", "hu", "ko", "hi"],  # 17 languages, free
            "piper": ["en", "es", "fr", "de", "it", "pt", "pl", "nl", "el", "cs", "fi", "ru", "uk", "tr", "ar", "zh", "ja", "ko", "hi", "th", "vi", "id", "ms", "tl", "sv", "da", "no", "is", "hr", "sk", "sl", "bg", "ro", "hu", "et", "lv", "lt"],  # 40+ languages
            "azure": "140+ languages",
            "google": "40+ voices, multiple languages",
            "openai": "Multiple languages"
        }


class VoiceManager:
    """
    Manages multiple voice providers, switch easily
    
    For automatic language routing, use SmartVoiceManager instead
    """
    
    def __init__(self, provider_name: str = "piper", **provider_kwargs):
        """
        Initialize voice manager with selected provider
        
        Args:
            provider_name: "piper", "azure", "google", "openai", "kyutai", "xtts", "coqui", "murf", "audixa"
            **provider_kwargs: Provider-specific arguments
        """
        self.providers = {}
        self.current_provider = None
        self._initialize_provider(provider_name, **provider_kwargs)
    
    def _initialize_provider(self, name: str, **kwargs):
        """Initialize a voice provider"""
        if name == "piper":
            try:
                self.providers["piper"] = PiperTTSProvider(**kwargs)
                self.current_provider = "piper"
            except Exception as e:
                print(f"Warning: Could not initialize Piper TTS: {e}")
        
        elif name == "azure":
            try:
                self.providers["azure"] = AzureTTSProvider(**kwargs)
                self.current_provider = "azure"
            except Exception as e:
                print(f"Warning: Could not initialize Azure TTS: {e}")
        
        elif name == "google":
            try:
                self.providers["google"] = GoogleTTSProvider(**kwargs)
                self.current_provider = "google"
            except Exception as e:
                print(f"Warning: Could not initialize Google TTS: {e}")
        
        elif name == "openai":
            try:
                self.providers["openai"] = OpenAITTSProvider(**kwargs)
                self.current_provider = "openai"
            except Exception as e:
                print(f"Warning: Could not initialize OpenAI TTS: {e}")
        
        elif name == "kyutai":
            try:
                self.providers["kyutai"] = KyutaiTTSProvider(**kwargs)
                self.current_provider = "kyutai"
            except Exception as e:
                print(f"Warning: Could not initialize Kyutai TTS: {e}")
                import traceback
                traceback.print_exc()
        
        elif name == "murf":
            try:
                from MurfTTSProvider import MurfTTSProvider
                self.providers["murf"] = MurfTTSProvider(**kwargs)
                self.current_provider = "murf"
            except Exception as e:
                print(f"Warning: Could not initialize Murf TTS: {e}")
        
        elif name == "audixa":
            try:
                from MurfTTSProvider import AudixaTTSProvider
                self.providers["audixa"] = AudixaTTSProvider(**kwargs)
                self.current_provider = "audixa"
            except Exception as e:
                print(f"Warning: Could not initialize Audixa TTS: {e}")
    
    def switch_provider(self, name: str, **kwargs):
        """Switch to a different provider"""
        if name not in self.providers:
            self._initialize_provider(name, **kwargs)
        else:
            self.current_provider = name
    
    def synthesize(self, text: str, voice_id: str = None, 
                  language: str = "en") -> bytes:
        """Synthesize speech using current provider"""
        if not self.current_provider:
            raise ValueError("No voice provider initialized")
        
        provider = self.providers[self.current_provider]
        return provider.synthesize(text, voice_id, language)
    
    def get_available_voices(self) -> list:
        """Get voices for current provider"""
        if not self.current_provider:
            return []
        
        provider = self.providers[self.current_provider]
        return provider.get_available_voices()
    
    def get_supported_languages(self) -> list:
        """Get supported languages (if provider supports this)"""
        if not self.current_provider:
            return []
        provider = self.providers[self.current_provider]
        
        # Check if provider has language info
        if hasattr(provider, 'get_available_languages'):
            return provider.get_available_languages()
        elif hasattr(provider, 'supported_languages'):
            return provider.supported_languages
        elif self.current_provider == "kyutai":
            return ["en", "fr"]
        elif self.current_provider == "xtts" or self.current_provider == "coqui":
            return ["en", "es", "fr", "de", "it", "pt", "pl", "tr", "ru", "nl", "cs", "ar", "zh-cn", "ja", "hu", "ko", "hi"]
        elif self.current_provider == "piper":
            return ["en", "es", "fr", "de", "it", "pt", "pl", "nl", "el", "cs", "fi", "ru", "uk", "tr", "ar", "zh", "ja", "ko", "hi"]
        else:
            return ["Multiple languages supported"]
    
    def estimate_cost(self, text: str) -> dict:
        """Estimate cost for generating speech"""
        char_count = len(text)
        
        # Estimate cost per character
        # Assumes average speaking rate: 150 words/min = ~750 chars/min
        
        costs = {
            "piper": 0,
            "kyutai": 0,
            "xtts": 0,
            "mimic3": 0,
            "azure": (char_count / 1_000_000) * 4,
            "google": (char_count / 1_000_000) * 4,
            "murf": (char_count / 750) * 0.01,  # $0.01 per minute
            "audixa": (char_count / 750) * 0.003,  # $0.003 per minute
            "openai": (char_count / 1_000_000) * 15,
        }
        
        return {
            "characters": char_count,
            "current_provider": self.current_provider,
            "estimated_cost": costs.get(self.current_provider, 0),
            "all_providers": costs
        }


if __name__ == "__main__":
    # Example usage
    print("Voice Provider System")
    print("=" * 60)
    
    # Try free provider first (Piper)
    try:
        manager = VoiceManager("piper")
        print(f"Using provider: {manager.current_provider}")
        print(f"Available voices: {manager.get_available_voices()}")
        
        # Test synthesis
        text = "Hello, I'm your Airbnb guest assistant. How can I help you today?"
        # audio = manager.synthesize(text)
        # print(f"Generated audio: {len(audio)} bytes")
        
        cost = manager.estimate_cost(text)
        print(f"Cost estimate: ${cost['estimated_cost']:.6f}")
        
    except Exception as e:
        print(f"Piper not available: {e}")
        print("Try: pip install piper-tts")
        print("\nOr use cloud provider:")
        print("  manager = VoiceManager('openai')  # $15/1M chars")
        print("  manager = VoiceManager('azure')   # $4/1M chars")

