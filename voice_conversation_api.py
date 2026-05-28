"""
Voice Conversation API - Complete call bot system
STT → Chatbot (KB + AI) → TTS
"""
import os
import sys
from pathlib import Path

# CRITICAL: Set HuggingFace cache BEFORE any imports that use it
# This prevents re-downloading models every time
try:
    from system_config import RESOURCE_CONFIG
    hf_cache = RESOURCE_CONFIG.get("hf_cache_dir")
    if hf_cache:
        os.environ["HF_HOME"] = hf_cache
        os.environ["HF_HUB_CACHE"] = hf_cache
        os.environ["TRANSFORMERS_CACHE"] = hf_cache
        os.environ["HF_DATASETS_CACHE"] = str(Path(hf_cache) / "datasets")
        print(f"[CACHE] Using HuggingFace cache: {hf_cache}")
except ImportError:
    pass

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import io
import tempfile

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

sys.path.insert(0, str(Path(__file__).parent))
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
from voice_conversation import VoiceConversationManager

app = Flask(__name__)
CORS(app)

# Initialize voice conversation manager
print("Initializing Voice Conversation System...")
try:
    conversation_manager = VoiceConversationManager(
        use_ai_fallback=True,
        ai_provider="gemini",  # Default to Gemini, with Llama fallback
        auto_route_languages=True
    )
    print("[OK] Voice conversation system ready!")
except Exception as e:
    print(f"[WARN] Warning: Could not initialize voice conversation system: {e}")
    conversation_manager = None

@app.route('/health', methods=['GET'])
def health():
    """Health check"""
    if not conversation_manager:
        return jsonify({
            'status': 'error',
            'message': 'Voice conversation system not initialized'
        }), 500
    
    langs = conversation_manager.get_available_languages()
    return jsonify({
        'status': 'ok',
        'stt_languages': langs.get('stt', []),
        'tts_providers': list(langs.get('tts', {}).keys()),
        'ai_fallback': conversation_manager.use_ai_fallback,
        'ai_provider': conversation_manager.ai_provider if conversation_manager.use_ai_fallback else None
    })

@app.route('/conversation', methods=['POST'])
def conversation():
    """
    Complete voice conversation: Audio → Text → Response → Audio
    
    Request:
        multipart/form-data:
        - audio: Audio file (WAV, MP3, etc.)
        - property_id: Optional property ID
        - host_name: Optional host name
        - language: Language code (default: "en")
    
    Returns:
        {
            "transcribed_text": "guest question",
            "response_text": "bot response",
            "response_audio": <audio_file>,
            "confidence": 0.85,
            "source": "answered_question",
            "language": "en",
            "requires_escalation": false
        }
    """
    if not conversation_manager:
        return jsonify({'error': 'Voice conversation system not initialized'}), 500
    
    if 'audio' not in request.files:
        return jsonify({'error': 'No audio file provided'}), 400
    
    audio_file = request.files['audio']
    property_id = request.form.get('property_id')
    host_name = request.form.get('host_name')
    language = request.form.get('language', 'en')
    
    # Save uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix='.wav') as tmp_file:
        audio_file.save(tmp_file.name)
        temp_path = tmp_file.name
    
    try:
        # Process voice message
        result = conversation_manager.process_voice_message(
            temp_path,
            property_id=property_id,
            host_name=host_name,
            language=language
        )
        
        # Return audio file
        return send_file(
            io.BytesIO(result['response_audio']),
            mimetype='audio/wav',
            as_attachment=True,
            download_name='response.wav',
            # Also include JSON metadata in headers
        )
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        try:
            os.unlink(temp_path)
        except:
            pass

@app.route('/conversation-json', methods=['POST'])
def conversation_json():
    """
    Same as /conversation but returns JSON with base64-encoded audio
    
    Returns:
        {
            "transcribed_text": "...",
            "response_text": "...",
            "response_audio_base64": "...",
            "confidence": 0.85,
            "source": "...",
            "language": "en"
        }
    """
    if not conversation_manager:
        return jsonify({'error': 'Voice conversation system not initialized'}), 500
    
    if 'audio' not in request.files:
        return jsonify({'error': 'No audio file provided'}), 400
    
    audio_file = request.files['audio']
    property_id = request.form.get('property_id')
    host_name = request.form.get('host_name')
    language = request.form.get('language', 'en')
    
    # Save uploaded file temporarily
    import base64
    # Get file extension from uploaded file
    filename = audio_file.filename or 'audio.webm'
    file_ext = '.' + filename.split('.')[-1] if '.' in filename else '.webm'
    
    with tempfile.NamedTemporaryFile(delete=False, suffix=file_ext) as tmp_file:
        audio_file.save(tmp_file.name)
        temp_path = tmp_file.name
    
    # Convert to WAV if needed (browsers often send WebM/Opus)
    try:
        if not temp_path.endswith('.wav'):
            print(f"Converting audio from {file_ext} to WAV...")
            try:
                from pydub import AudioSegment
                audio = AudioSegment.from_file(temp_path)
                # Convert to mono, 24kHz (Kyutai's preferred format)
                audio = audio.set_channels(1).set_frame_rate(24000)
                wav_path = temp_path.rsplit('.', 1)[0] + '.wav'
                audio.export(wav_path, format='wav')
                # Remove original file
                try:
                    os.unlink(temp_path)
                except:
                    pass
                temp_path = wav_path
                print(f"Converted to: {temp_path}")
            except ImportError:
                print("Warning: pydub not available for audio conversion")
                print("Note: Install ffmpeg for audio conversion: https://ffmpeg.org/download.html")
                print("Attempting to process as-is (may fail if format not supported)...")
            except Exception as e:
                print(f"Warning: Audio conversion failed: {e}")
                print("This might be due to missing ffmpeg. Install from: https://ffmpeg.org/download.html")
                print("Attempting to process as-is...")
    except Exception as e:
        print(f"Warning: Could not convert audio format: {e}")
        print("Attempting to process as-is...")
    
    try:
        # Process voice message
        print(f"Processing voice message: {temp_path}")
        result = conversation_manager.process_voice_message(
            temp_path,
            property_id=property_id,
            host_name=host_name,
            language=language
        )
        
        # Encode audio to base64
        audio_base64 = base64.b64encode(result['response_audio']).decode('utf-8')
        
        return jsonify({
            'transcribed_text': result['transcribed_text'],
            'response_text': result['response_text'],
            'response_audio_base64': audio_base64,
            'confidence': result['confidence'],
            'source': result['source'],
            'language': result['language'],
            'property_id': result.get('property_id'),
            'requires_escalation': result.get('requires_escalation', False)
        })
    
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"\n{'='*60}")
        print(f"ERROR in conversation-json endpoint:")
        print(f"Error: {e}")
        print(f"{'='*60}")
        print(error_details)
        print(f"{'='*60}\n")
        
        # Get the last few lines of traceback for user-friendly error
        tb_lines = error_details.split('\n')
        relevant_lines = [line for line in tb_lines[-10:] if line.strip()]
        
        return jsonify({
            'error': str(e),
            'details': '\n'.join(relevant_lines[-3:]) if relevant_lines else 'No additional details',
            'type': type(e).__name__
        }), 500
    finally:
        try:
            os.unlink(temp_path)
        except:
            pass

@app.route('/conversation-text', methods=['POST'])
def conversation_text():
    """
    Voice conversation but return text only (no audio)
    Useful for testing or when client handles TTS
    
    Request:
        multipart/form-data:
        - audio: Audio file
        - property_id: Optional
        - host_name: Optional
        - language: Optional (default: "en")
    
    Returns:
        {
            "transcribed_text": "...",
            "response_text": "...",
            "confidence": 0.85,
            "source": "..."
        }
    """
    if not conversation_manager:
        return jsonify({'error': 'Voice conversation system not initialized'}), 500
    
    if 'audio' not in request.files:
        return jsonify({'error': 'No audio file provided'}), 400
    
    audio_file = request.files['audio']
    property_id = request.form.get('property_id')
    host_name = request.form.get('host_name')
    language = request.form.get('language', 'en')
    
    # Save uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix='.wav') as tmp_file:
        audio_file.save(tmp_file.name)
        temp_path = tmp_file.name
    
    try:
        # Only do STT + Chatbot (skip TTS)
        transcribed_text = conversation_manager.stt_manager.transcribe(temp_path, language=language)
        
        response_data = conversation_manager.chatbot.generate_response(
            transcribed_text,
            property_id=property_id,
            host_name=host_name
        )
        
        # AI fallback if needed
        if response_data.get('confidence', 0) < 0.6 and conversation_manager.use_ai_fallback:
            ai_response = conversation_manager._get_ai_response(
                transcribed_text,
                context={
                    'listing_info': response_data.get('listing_title', ''),
                    'property_id': property_id
                }
            )
            if ai_response:
                response_data['response'] = ai_response
                response_data['source'] = f"{response_data.get('source', 'unknown')}_ai_fallback"
        
        return jsonify({
            'transcribed_text': transcribed_text,
            'response_text': response_data.get('response', ''),
            'confidence': response_data.get('confidence', 0.0),
            'source': response_data.get('source', 'unknown'),
            'property_id': response_data.get('listing_id'),
            'requires_escalation': response_data.get('requires_escalation', False)
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        try:
            os.unlink(temp_path)
        except:
            pass

@app.route('/languages', methods=['GET'])
def get_languages():
    """Get available languages for STT and TTS"""
    if not conversation_manager:
        return jsonify({'error': 'Voice conversation system not initialized'}), 500
    
    langs = conversation_manager.get_available_languages()
    return jsonify(langs)

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5002))
    print(f"\n{'='*60}")
    print("Voice Conversation API (Call Bot System)")
    print(f"{'='*60}")
    print(f"Running on port {port}")
    print(f"Endpoints:")
    print(f"  POST /conversation - Complete voice conversation (returns audio)")
    print(f"  POST /conversation-json - Voice conversation (returns JSON with base64 audio)")
    print(f"  POST /conversation-text - Voice conversation (returns text only)")
    print(f"  GET /languages - Get available languages")
    print(f"  GET /health - Health check")
    print(f"{'='*60}\n")
    
    if conversation_manager:
        langs = conversation_manager.get_available_languages()
        print(f"STT Languages: {langs.get('stt', [])}")
        print(f"TTS Providers: {list(langs.get('tts', {}).keys())}")
        print(f"AI Fallback: {'[ENABLED]' if conversation_manager.use_ai_fallback else '[DISABLED]'}")
        if conversation_manager.use_ai_fallback:
            print(f"AI Provider: {conversation_manager.ai_provider}")
    
    app.run(host='0.0.0.0', port=port)


