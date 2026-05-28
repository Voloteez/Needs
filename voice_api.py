"""
Voice API - Add voice to chatbot responses
Integrates with chatbot API to add speech synthesis
"""
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import io
import os
import sys
from pathlib import Path

# Add voice provider
sys.path.insert(0, str(Path(__file__).parent))
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
from voice_provider import VoiceManager
from stt_provider import STTManager

app = Flask(__name__)
CORS(app)

# Initialize voice manager (TTS)
# Start with free provider, can switch to paid later
provider_name = os.getenv("VOICE_PROVIDER", "kyutai")  # Default: Kyutai TTS (best for real-time)
voice_manager = VoiceManager(provider_name, use_gpu=True)

# Initialize STT manager
stt_provider_name = os.getenv("STT_PROVIDER", "kyutai")  # Default: Kyutai STT
stt_manager = STTManager(stt_provider_name, use_gpu=True, enable_vad=True)

@app.route('/health', methods=['GET'])
def health():
    """Health check"""
    return jsonify({
        'status': 'ok',
        'tts': {
            'provider': voice_manager.current_provider,
            'voices': voice_manager.get_available_voices()
        },
        'stt': {
            'provider': stt_provider_name,
            'available': stt_manager.provider is not None,
            'languages': stt_manager.provider.get_available_languages() if stt_manager.provider else [],
            'vad_enabled': stt_manager.provider.is_vad_available() if stt_manager.provider else False
        }
    })

@app.route('/synthesize', methods=['POST'])
def synthesize():
    """
    Convert text to speech
    
    Request:
    {
        "text": "Hello, how can I help you?",
        "voice_id": "en-US-JennyNeural",  // optional (voice name or path to audio for cloning)
        "language": "en",                  // optional
        "format": "mp3"                    // optional, mp3 or wav
        "clone_voice": false               // optional, for voice cloning: use voice_id as reference audio
    }
    
    Returns: Audio file
    """
    data = request.get_json()
    if not data or 'text' not in data:
        return jsonify({'error': 'Missing "text" field'}), 400
    
    text = data['text']
    voice_id = data.get('voice_id')
    language = data.get('language', 'en')
    audio_format = data.get('format', 'wav')
    clone_voice = data.get('clone_voice', False)
    
    try:
        # For voice cloning, voice_id should be a path to reference audio
        if clone_voice and voice_id:
            # Ensure voice_id is a valid file path
            if not os.path.exists(voice_id):
                return jsonify({'error': f'Reference audio not found: {voice_id}'}), 400
            # voice_id is already a path, pass it directly
            pass
        elif clone_voice:
            return jsonify({'error': 'clone_voice=true requires voice_id (path to reference audio)'}), 400
        
        # Generate speech
        audio_data = voice_manager.synthesize(text, voice_id, language)
        
        # Convert format if needed
        if audio_format == 'mp3' and audio_data.startswith(b'RIFF'):
            # Convert WAV to MP3 if needed
            try:
                from pydub import AudioSegment
                audio = AudioSegment.from_wav(io.BytesIO(audio_data))
                buffer = io.BytesIO()
                audio.export(buffer, format="mp3")
                audio_data = buffer.getvalue()
                mimetype = 'audio/mpeg'
            except ImportError:
                return jsonify({'error': 'pydub required for MP3 conversion'}), 500
        elif audio_format == 'wav':
            mimetype = 'audio/wav'
        else:
            mimetype = 'audio/mpeg' if audio_format == 'mp3' else 'audio/wav'
        
        # Return audio file
        return send_file(
            io.BytesIO(audio_data),
            mimetype=mimetype,
            as_attachment=True,
            download_name=f"speech.{audio_format}"
        )
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/voices', methods=['GET'])
def get_voices():
    """Get available voices"""
    return jsonify({
        'provider': voice_manager.current_provider,
        'voices': voice_manager.get_available_voices()
    })

@app.route('/estimate-cost', methods=['POST'])
def estimate_cost():
    """Estimate cost for speech synthesis"""
    data = request.get_json()
    text = data.get('text', '')
    
    cost_info = voice_manager.estimate_cost(text)
    return jsonify(cost_info)

@app.route('/clone-voice', methods=['POST'])
def clone_voice():
    """
    Clone a voice from reference audio (Kyutai TTS)
    
    Request:
    {
        "reference_audio": "/path/to/audio.wav"  // Path to reference audio file (10 seconds)
    }
    
    Returns:
    {
        "voice_id": "/path/to/audio.wav",
        "message": "Voice cloned successfully"
    }
    """
    if voice_manager.current_provider != "kyutai":
        return jsonify({
            'error': 'Voice cloning currently available with Kyutai TTS',
            'current_provider': voice_manager.current_provider
        }), 400
    
    data = request.get_json()
    reference_audio = data.get('reference_audio')
    
    if not reference_audio:
        return jsonify({'error': 'Missing "reference_audio" field'}), 400
    
    # For Kyutai, voice_id is just the path to the reference audio
    # The voice will be used when you call /synthesize with voice_id set
    return jsonify({
        'voice_id': reference_audio,
        'message': 'Voice reference saved. Use this voice_id in /synthesize to clone the voice'
    })

@app.route('/switch-provider', methods=['POST'])
def switch_provider():
    """Switch voice provider"""
    data = request.get_json()
    provider_name = data.get('provider')
    
    if not provider_name:
        return jsonify({'error': 'Missing "provider" field'}), 400
    
    try:
        # For Kyutai, allow GPU setting
        use_gpu = data.get('use_gpu', True)
        if provider_name == "kyutai":
            voice_manager.switch_provider(provider_name, use_gpu=use_gpu)
        else:
            voice_manager.switch_provider(provider_name)
        return jsonify({
            'status': 'ok',
            'provider': voice_manager.current_provider,
            'voices': voice_manager.get_available_voices()
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/transcribe', methods=['POST'])
def transcribe():
    """
    Transcribe audio file to text (Speech-to-Text)
    
    Request:
    {
        "audio_path": "/path/to/audio.wav",  // Path to audio file
        "language": "en",                      // optional, "en" or "fr"
        "return_timestamps": false             // optional, include word timestamps
    }
    
    Returns:
    {
        "text": "transcribed text here",
        "language": "en",
        "timestamps": null  // or array of timestamps if return_timestamps=true
    }
    """
    data = request.get_json()
    if not data or 'audio_path' not in data:
        return jsonify({'error': 'Missing "audio_path" field'}), 400
    
    audio_path = data['audio_path']
    language = data.get('language', 'en')
    return_timestamps = data.get('return_timestamps', False)
    
    try:
        result = stt_manager.transcribe(
            audio_path, 
            language=language, 
            return_timestamps=return_timestamps
        )
        
        if return_timestamps and isinstance(result, dict):
            return jsonify({
                'text': result['text'],
                'language': language,
                'timestamps': result.get('timestamps'),
                'words': result.get('words', [])
            })
        else:
            return jsonify({
                'text': result,
                'language': language
            })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/transcribe-upload', methods=['POST'])
def transcribe_upload():
    """
    Transcribe uploaded audio file to text
    
    Request: multipart/form-data with 'audio' file
    
    Returns:
    {
        "text": "transcribed text here",
        "language": "en"
    }
    """
    if 'audio' not in request.files:
        return jsonify({'error': 'No audio file provided'}), 400
    
    audio_file = request.files['audio']
    language = request.form.get('language', 'en')
    return_timestamps = request.form.get('return_timestamps', 'false').lower() == 'true'
    
    # Save uploaded file temporarily
    import tempfile
    with tempfile.NamedTemporaryFile(delete=False, suffix='.wav') as tmp_file:
        audio_file.save(tmp_file.name)
        temp_path = tmp_file.name
    
    try:
        result = stt_manager.transcribe(
            temp_path, 
            language=language, 
            return_timestamps=return_timestamps
        )
        
        if return_timestamps and isinstance(result, dict):
            return jsonify({
                'text': result['text'],
                'language': language,
                'timestamps': result.get('timestamps'),
                'words': result.get('words', [])
            })
        else:
            return jsonify({
                'text': result,
                'language': language
            })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        # Clean up temp file
        try:
            os.unlink(temp_path)
        except:
            pass

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5001))
    print(f"Voice API running on port {port}")
    print(f"Current provider: {voice_manager.current_provider}")
    app.run(host='0.0.0.0', port=port)

