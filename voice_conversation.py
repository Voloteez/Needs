"""
Complete Voice Conversation System
STT → Chatbot (Knowledge Base + AI Fallback) → TTS
"""
import sys
import os
from pathlib import Path
from typing import Dict, Any, Optional

# Load environment variables from .env file
try:
    from dotenv import load_dotenv
    # Try loading from project root
    env_paths = [
        Path(__file__).parent.parent.parent / ".env",  # Project root
        Path(__file__).parent.parent.parent.parent / ".env",  # One level up
        Path.cwd() / ".env",  # Current working directory
    ]
    for env_path in env_paths:
        if env_path.exists():
            load_dotenv(env_path)
            break
except ImportError:
    # python-dotenv not installed, will use os.getenv directly
    pass

# Add system config to path
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

# Get paths from system config
try:
    from system_config import PATHS
    responder_dir = PATHS["responder"]
    answers_dir = PATHS["chatbot_answers"]
    data_dir = PATHS["knowledge_base"]
except ImportError:
    # Fallback if config not available
    responder_dir = Path(__file__).parent.parent / "airbnb-scraper" / "responder"
    answers_dir = Path(__file__).parent.parent / "airbnb-scraper" / "chatbot-answers"
    data_dir = Path(__file__).parent.parent / "airbnb-scraper" / "data" / "hosts"

sys.path.insert(0, str(responder_dir))
sys.path.insert(0, str(answers_dir.parent))

from voice_provider import SmartVoiceManager
from stt_provider import STTManager

# Import from responder
from knowledge_base import KnowledgeBase

# Import chatbot - try enhanced first, fallback to regular
try:
    from enhanced_chatbot import EnhancedChatbotResponder
    from chatbot_answers.answer_manager import AnswerManager
except ImportError:
    try:
        # Try alternative path
        sys.path.insert(0, str(answers_dir))
        from answer_manager import AnswerManager
        from enhanced_chatbot import EnhancedChatbotResponder
    except ImportError:
        # Fallback to basic chatbot if answer manager not available
        from chatbot import ChatbotResponder as EnhancedChatbotResponder
        AnswerManager = None


class VoiceConversationManager:
    """
    Complete voice conversation system - like a call bot
    
    Flow:
    1. Guest speaks → STT → Text
    2. Text → Chatbot (Knowledge Base + AI Fallback) → Response
    3. Response → TTS → Audio
    
    Supports multiple languages with automatic provider routing
    """
    
    def __init__(self, knowledge_base_path: str = None, 
                 use_ai_fallback: bool = True,
                 ai_provider: str = "gemini",
                 auto_route_languages: bool = True):
        """
        Initialize voice conversation manager
        
        Args:
            knowledge_base_path: Path to knowledge base data directory
            use_ai_fallback: Use Gemini/Llama when KB doesn't have answer
            ai_provider: "gemini" or "llama" for AI fallback
            auto_route_languages: Automatically route to best TTS provider per language
        """
        # Initialize knowledge base
        if knowledge_base_path is None:
            # Use path from system config
            try:
                from system_config import PATHS
                kb_path = Path(PATHS["knowledge_base"])
            except ImportError:
                # Fallback path
                kb_path = Path(__file__).parent.parent / "airbnb-scraper" / "data" / "hosts"
        else:
            kb_path = Path(knowledge_base_path)
        
        print(f"Loading knowledge base from: {kb_path}")
        self.kb = KnowledgeBase(str(kb_path))
        
        # Initialize answer manager (if available)
        if AnswerManager is not None:
            try:
                self.answer_manager = AnswerManager()
                # Initialize chatbot with answer manager
                self.chatbot = EnhancedChatbotResponder(self.kb, self.answer_manager)
            except Exception as e:
                print(f"Warning: Could not use enhanced chatbot: {e}")
                from chatbot import ChatbotResponder
                self.chatbot = ChatbotResponder(self.kb)
                self.answer_manager = None
        else:
            # Use basic chatbot
            from chatbot import ChatbotResponder
            self.chatbot = ChatbotResponder(self.kb)
            self.answer_manager = None
        
        # Initialize AI fallback if enabled
        self.use_ai_fallback = use_ai_fallback
        self.ai_provider = ai_provider
        if use_ai_fallback:
            self._init_ai_fallback()
        
        # Initialize STT (Speech-to-Text) - LAZY LOADING to save memory
        # STT will load when first transcription is requested
        print("[INFO] STT will load on-demand to save memory at startup")
        try:
            from system_config import RESOURCE_CONFIG
            use_gpu = RESOURCE_CONFIG.get("use_gpu", False)
        except ImportError:
            use_gpu = False  # Default to CPU
        # Store config but don't initialize yet
        self._stt_use_gpu = use_gpu
        self.stt_manager = None  # Will be initialized on first use
        
        # Initialize TTS (Text-to-Speech) with smart routing - CPU only
        print("Initializing TTS...")
        if auto_route_languages:
            # Smart routing: Kyutai for EN/FR, XTTS for 17 languages, Piper as fallback
            self.tts_manager = SmartVoiceManager(
                fallback_provider="xtts",
                auto_route=True,
                use_gpu=use_gpu
            )
        else:
            from voice_provider import VoiceManager
            self.tts_manager = VoiceManager("kyutai", use_gpu=use_gpu)
        
        print("[OK] Voice conversation system ready!")
    
    def _load_env_file(self):
        """Load environment variables from .env file"""
        try:
            from dotenv import load_dotenv
            
            # Try multiple locations for .env file
            env_paths = [
                Path(__file__).parent.parent.parent / ".env",  # Project root
                Path(__file__).parent.parent.parent.parent / ".env",  # One level up
                Path.cwd() / ".env",  # Current working directory
            ]
            
            # Also try from system_config if available
            try:
                from system_config import PATHS
                env_paths.insert(0, Path(PATHS["airbnb_scraper"]).parent.parent / ".env")
            except ImportError:
                pass
            
            for env_path in env_paths:
                if env_path.exists():
                    print(f"Loading .env file from: {env_path}")
                    load_dotenv(env_path, override=False)  # Don't override existing env vars
                    return True
            return False
        except ImportError:
            # python-dotenv not installed, try manual parsing as fallback
            try:
                env_paths = [
                    Path(__file__).parent.parent.parent / ".env",
                    Path(__file__).parent.parent.parent.parent / ".env",
                    Path.cwd() / ".env",
                ]
                for env_path in env_paths:
                    if env_path.exists():
                        print(f"Loading .env file from: {env_path} (manual parsing)")
                        with open(env_path, 'r') as f:
                            for line in f:
                                line = line.strip()
                                if line and not line.startswith('#') and '=' in line:
                                    key, value = line.split('=', 1)
                                    key = key.strip()
                                    value = value.strip().strip('"\'')
                                    if not os.getenv(key):
                                        os.environ[key] = value
                        return True
                return False
            except Exception as e:
                print(f"Warning: Could not load .env file: {e}")
                return False
        except Exception as e:
            print(f"Warning: Could not load .env file: {e}")
            return False
    
    def _init_ai_fallback(self):
        """Initialize AI fallback (Gemini or Llama)
        If Gemini is requested but not available, falls back to Llama automatically
        """
        # Load .env file first
        self._load_env_file()
        
        try:
            if self.ai_provider == "gemini":
                # Check if Gemini API key is available
                api_key = os.getenv("GEMINI_API_KEY")
                
                if api_key:
                    print("[OK] Gemini AI fallback enabled (primary)")
                    self.ai_client = "gemini"
                    # Also check if Llama is available as backup
                    hf_token = os.getenv("HF_TOKEN")
                    if hf_token:
                        print("[OK] Llama available as fallback")
                else:
                    print("[WARN] Gemini API key not found, checking Llama fallback...")
                    # Try Llama as fallback
                    hf_token = os.getenv("HF_TOKEN") or os.getenv("HUGGINGFACE_TOKEN")
                    if hf_token:
                        print("[OK] Using Llama AI fallback (Gemini unavailable)")
                        self.ai_provider = "llama"  # Switch to Llama as primary
                        self.ai_client = "llama"
                    else:
                        print("[WARN] No AI fallback available (Gemini and Llama both unavailable)")
                        self.use_ai_fallback = False
            elif self.ai_provider == "llama":
                hf_token = os.getenv("HF_TOKEN")
                if hf_token:
                    print("[OK] Llama AI fallback enabled (Hugging Face)")
                    self.ai_client = "llama"
                else:
                    print("[WARN] HF_TOKEN not found. Llama AI fallback disabled.")
                    self.use_ai_fallback = False
            else:
                self.use_ai_fallback = False
        except Exception as e:
            print(f"[ERROR] Could not initialize AI fallback: {e}")
            # Still try to enable if possible
            if self.ai_provider == "gemini":
                hf_token = os.getenv("HF_TOKEN")
                if hf_token:
                    print("[OK] Using Llama as fallback after error")
                    self.ai_provider = "llama"
                    self.ai_client = "llama"
                else:
                    self.use_ai_fallback = False
            else:
                self.use_ai_fallback = False
    
    def _get_ai_response(self, query: str, context: Dict[str, Any] = None) -> str:
        """Get AI response when knowledge base doesn't have answer
        Tries Gemini first, falls back to Llama if Gemini fails
        """
        if not self.use_ai_fallback:
            return None
        
        # Try primary AI provider first (usually Gemini)
        try:
            if self.ai_provider == "gemini":
                response = self._get_gemini_response(query, context)
                if response:
                    return response
                # Gemini failed, try Llama as fallback
                print("Gemini failed, trying Llama fallback...")
                return self._get_llama_response(query, context)
            elif self.ai_provider == "llama":
                # If Llama is primary, just use it
                return self._get_llama_response(query, context)
        except Exception as e:
            print(f"Primary AI ({self.ai_provider}) error: {e}")
            # If Gemini was primary and failed, try Llama
            if self.ai_provider == "gemini":
                try:
                    print("Trying Llama as fallback...")
                    return self._get_llama_response(query, context)
                except Exception as e2:
                    print(f"Llama fallback also failed: {e2}")
            return None
    
    def _get_gemini_response(self, query: str, context: Dict[str, Any] = None) -> str:
        """Get response from Gemini API"""
        # Check if API key is available first
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            # Try loading from .env file
            env_path = Path(__file__).parent.parent.parent / ".env"
            if not env_path.exists():
                env_path = Path(__file__).parent.parent.parent.parent / ".env"
            if env_path.exists():
                with open(env_path, 'r') as f:
                    for line in f:
                        if line.startswith('GEMINI_API_KEY='):
                            api_key = line.split('=', 1)[1].strip().strip('"\'')
                            break
        
        if not api_key:
            raise ValueError("Gemini API key not found")
        
        try:
            # Try Python SDK first
            try:
                import google.generativeai as genai
                
                genai.configure(api_key=api_key)
                model = genai.GenerativeModel('gemini-2.0-flash-exp')  # Use latest model
                
                # Build context-aware prompt
                listing_info = context.get('listing_info', '') if context else ''
                property_id = context.get('property_id', '') if context else ''
                
                prompt = f"""You are a helpful Airbnb guest assistant. Answer the guest's question based on the knowledge available.

{listing_info if listing_info else ''}

Guest Question: {query}

Provide a helpful, concise, and accurate answer. If you're not certain about specific details, suggest contacting the host directly via Airbnb messaging."""
                
                response = model.generate_content(prompt)
                if response and response.text:
                    return response.text
                else:
                    raise ValueError("Gemini returned empty response")
            except ImportError:
                # Fallback to direct API call
                import requests
                
                # api_key already checked at function start
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key={api_key}"
                
                listing_info = context.get('listing_info', '') if context else ''
                prompt = f"""You are a helpful Airbnb guest assistant. Answer the guest's question.

{listing_info}

Guest Question: {query}

Provide a helpful, concise answer. If uncertain, suggest contacting the host."""
                
                payload = {
                    "contents": [{
                        "parts": [{"text": prompt}]
                    }]
                }
                
                response = requests.post(url, json=payload, timeout=10)
                if response.status_code == 429:
                    raise ValueError(f"Gemini API rate limit exceeded: {response.status_code}")
                response.raise_for_status()
                data = response.json()
                
                if data.get('candidates') and len(data['candidates']) > 0:
                    text = data['candidates'][0]['content']['parts'][0]['text']
                    if text:
                        return text
                    raise ValueError("Gemini returned empty response")
                
                raise ValueError("Gemini API returned no candidates")
        except ValueError:
            # Re-raise ValueError (for fallback logic)
            raise
        except Exception as e:
            print(f"Gemini API error: {e}")
            raise ValueError(f"Gemini API failed: {e}")
    
    def _get_llama_response(self, query: str, context: Dict[str, Any] = None) -> str:
        """Get response from Llama (Hugging Face Inference API)"""
        try:
            from huggingface_hub import InferenceClient
            
            # Check for HF token
            hf_token = os.getenv("HF_TOKEN")
            if not hf_token:
                raise ValueError("HF_TOKEN environment variable not set. Llama fallback requires HuggingFace token.")
            
            # Build context for Llama
            listing_info = context.get('listing_info', '') if context else ''
            
            # Create a prompt similar to Gemini
            prompt = f"""You are a helpful Airbnb guest assistant. Answer the guest's question.

{listing_info if listing_info else ''}

Guest Question: {query}

Provide a helpful, concise, and accurate answer. If you're not certain about specific details, suggest contacting the host directly via Airbnb messaging."""
            
            # Use Llama 3.1-8B via HF Inference API
            model_name = os.environ.get("LLAMA_MODEL", "meta-llama/Llama-3.1-8B-Instruct")
            
            client = InferenceClient(token=hf_token)
            
            result = client.text_generation(
                prompt,
                model=model_name,
                max_new_tokens=300,
                temperature=0.7,
            )
            
            if result and result.strip():
                return result.strip()
            else:
                raise ValueError("Llama returned empty response")
                
        except ImportError:
            raise ValueError("huggingface_hub not installed. Install with: pip install huggingface_hub")
        except Exception as e:
            print(f"Llama inference error: {e}")
            raise  # Re-raise so caller knows it failed
    
    def process_voice_message(self, audio_path: str, 
                             property_id: str = None,
                             host_name: str = None,
                             language: str = "en") -> Dict[str, Any]:
        """
        Complete voice conversation: Audio → Text → Response → Audio
        
        Args:
            audio_path: Path to audio file from guest
            property_id: Optional property ID to focus search
            host_name: Optional host name
            language: Language code (auto-detected or manual)
        
        Returns:
            Dict with transcribed text, chatbot response, and audio bytes
        """
        # Step 1: STT - Speech to Text (lazy load if needed)
        if self.stt_manager is None:
            print("[LOADING] Loading STT on-demand...")
            from stt_provider import STTManager
            self.stt_manager = STTManager("kyutai", use_gpu=self._stt_use_gpu, enable_vad=True)
        
        print(f"Transcribing audio: {audio_path}")
        try:
            transcribed_text = self.stt_manager.transcribe(audio_path, language=language)
            print(f"Guest said: {transcribed_text}")
        except Exception as e:
            print(f"STT Error: {e}")
            import traceback
            traceback.print_exc()
            raise
        
        # Step 2: Chatbot - Get response
        print("Getting chatbot response...")
        if not transcribed_text or not transcribed_text.strip():
            raise ValueError("Cannot process empty transcription. Audio might be too short, silent, or format is unsupported.")
        
        response_data = self.chatbot.generate_response(
            transcribed_text,
            property_id=property_id,
            host_name=host_name
        )
        
        response_text = response_data.get('response', '')
        confidence = response_data.get('confidence', 0.0)
        source = response_data.get('source', 'unknown')
        
        # Step 3: AI Fallback if confidence is low
        if confidence < 0.6 and self.use_ai_fallback:
            print(f"Low confidence ({confidence:.2f}), trying AI fallback...")
            try:
                ai_response = self._get_ai_response(
                    transcribed_text,
                    context={
                        'listing_info': response_data.get('listing_title', ''),
                        'property_id': property_id,
                        'confidence': confidence
                    }
                )
                if ai_response:
                    response_text = ai_response
                    source = f"{source}_ai_fallback_{self.ai_provider}"
                    confidence = 0.65  # AI responses have medium confidence
                else:
                    print("AI fallback returned no response, using original response")
            except Exception as e:
                print(f"AI fallback error (non-fatal): {e}")
                print("Continuing with original response...")
        
        print(f"Bot response: {response_text[:100]}...")
        print(f"Confidence: {confidence:.2f}, Source: {source}")
        
        # Step 4: TTS - Text to Speech
        print("Generating speech...")
        try:
            # Detect language from response if needed
            audio_response = self.tts_manager.synthesize(
                response_text,
                language=language
            )
            print("[OK] Speech generated")
        except Exception as e:
            print(f"TTS Error: {e}")
            import traceback
            traceback.print_exc()
            raise
        
        return {
            'transcribed_text': transcribed_text,
            'response_text': response_text,
            'response_audio': audio_response,
            'confidence': confidence,
            'source': source,
            'language': language,
            'property_id': response_data.get('listing_id'),
            'requires_escalation': response_data.get('requires_escalation', False)
        }
    
    def chat_streaming(self, audio_chunks, 
                      property_id: str = None,
                      host_name: str = None,
                      language: str = "en"):
        """
        Streaming voice conversation (for real-time)
        
        Yields:
            Dict with transcription segments and responses
        """
        # Lazy load STT if needed
        if self.stt_manager is None:
            print("[LOADING] Loading STT on-demand...")
            from stt_provider import STTManager
            self.stt_manager = STTManager("kyutai", use_gpu=self._stt_use_gpu, enable_vad=True)
        
        # Stream STT
        full_text = ""
        for segment in self.stt_manager.transcribe_streaming(audio_chunks, language=language):
            full_text += segment.get('text', '')
            
            # Check if user stopped speaking (VAD)
            if segment.get('speaking') == False and full_text.strip():
                # Process complete utterance
                response_data = self.chatbot.generate_response(
                    full_text,
                    property_id=property_id,
                    host_name=host_name
                )
                
                # Generate audio response
                response_text = response_data.get('response', '')
                audio_response = self.tts_manager.synthesize(
                    response_text,
                    language=language
                )
                
                yield {
                    'transcribed_text': full_text,
                    'response_text': response_text,
                    'response_audio': audio_response,
                    'confidence': response_data.get('confidence', 0.0),
                    'source': response_data.get('source', 'unknown')
                }
                
                full_text = ""  # Reset for next utterance
    
    def get_available_languages(self) -> Dict[str, list]:
        """Get available languages for STT and TTS"""
        stt_langs = []
        if self.stt_manager and hasattr(self.stt_manager, 'provider') and self.stt_manager.provider:
            stt_langs = self.stt_manager.provider.get_available_languages()
        
        return {
            'stt': stt_langs,
            'tts': self.tts_manager.get_supported_languages() if hasattr(self.tts_manager, 'get_supported_languages') else {}
        }


if __name__ == "__main__":
    # Test the voice conversation system
    print("Testing Voice Conversation System...")
    
    manager = VoiceConversationManager(
        use_ai_fallback=True,
        ai_provider="gemini"
    )
    
    print(f"\nAvailable languages:")
    langs = manager.get_available_languages()
    print(f"STT: {langs['stt']}")
    print(f"TTS: {langs['tts']}")
    
    print("\n[OK] Voice conversation system initialized!")
    print("\nUsage:")
    print('  result = manager.process_voice_message("audio.wav", language="en")')
    print('  # Returns: transcribed text, response text, response audio, etc.')

