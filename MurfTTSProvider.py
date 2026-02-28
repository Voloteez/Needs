"""
Murf AI TTS Provider
Cost: $0.01 per minute (very affordable!)
Quality: 9/10
Speed: 55ms latency (very fast!)
"""
import requests
from voice_provider import VoiceProvider


class MurfTTSProvider(VoiceProvider):
    """
    Murf AI TTS Provider
    API: https://murf.ai/text-to-speech-api
    """
    
    def __init__(self, api_key: str = None):
        """
        Initialize Murf TTS
        
        Args:
            api_key: Murf API key
        """
        import os
        self.api_key = api_key or os.getenv("MURF_API_KEY")
        self.base_url = "https://api.murf.ai/v1"
    
    def synthesize(self, text: str, voice_id: str = "en-US-Aria",
                  language: str = "en-US", **kwargs) -> bytes:
        """Synthesize using Murf AI"""
        headers = {
            "api-key": self.api_key,
            "Content-Type": "application/json"
        }
        
        payload = {
            "text": text,
            "voice": voice_id,
            "output_format": "mp3"
        }
        
        # Generate speech
        response = requests.post(
            f"{self.base_url}/tts",
            headers=headers,
            json=payload
        )
        response.raise_for_status()
        
        # Get audio URL or data
        result = response.json()
        audio_url = result.get('audio_url') or result.get('data')
        
        if audio_url:
            audio_response = requests.get(audio_url)
            return audio_response.content
        
        return result.get('audio_data', b'')
    
    def get_available_voices(self) -> list:
        """Get available Murf voices (150+ voices!)"""
        return [
            "en-US-Aria",  # Female
            "en-US-Bella", # Female
            "en-US-Chris", # Male
            "en-US-David", # Male
            # 150+ more available via API
        ]


class AudixaTTSProvider(VoiceProvider):
    """
    Audixa TTS Provider
    Cost: $0.003 per minute (very cheap!)
    Quality: 9/10 (ultra-realistic)
    """
    
    def __init__(self, api_key: str = None):
        import os
        self.api_key = api_key or os.getenv("AUDIXA_API_KEY")
        self.base_url = "https://api.audixa.ai/v1"
    
    def synthesize(self, text: str, voice_id: str = "en-US-Female-1",
                  language: str = "en-US", **kwargs) -> bytes:
        """Synthesize using Audixa"""
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "text": text,
            "voice": voice_id,
            "format": "mp3"
        }
        
        response = requests.post(
            f"{self.base_url}/tts",
            headers=headers,
            json=payload
        )
        response.raise_for_status()
        
        return response.content
    
    def get_available_voices(self) -> list:
        return [
            "en-US-Female-1",
            "en-US-Female-2",
            "en-US-Male-1",
            "en-US-Male-2",
        ]


# Add to VoiceManager
# manager._initialize_provider("murf", api_key="...")
# manager._initialize_provider("audixa", api_key="...")

