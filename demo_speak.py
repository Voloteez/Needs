"""
Simple Voice Demo - Just speak and get responses
Automatically starts recording - no menu needed
"""
import sys
from pathlib import Path

# Fix Unicode encoding for Windows console
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

sys.path.insert(0, str(Path(__file__).parent))
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
from voice_conversation import VoiceConversationManager
import tempfile
import os
import time

# Audio libraries
try:
    import sounddevice as sd
    import soundfile as sf
    import numpy as np
    AUDIO_AVAILABLE = True
except ImportError:
    AUDIO_AVAILABLE = False
    print("⚠ Install: pip install sounddevice soundfile")

def record_audio(duration=5, sample_rate=24000):
    """Record audio from microphone"""
    if not AUDIO_AVAILABLE:
        print("Audio not available. Install: pip install sounddevice soundfile")
        return None
    
    print(f"\n🎤 Recording {duration} seconds... SPEAK NOW!\n")
    
    try:
        audio_data = sd.rec(
            int(duration * sample_rate),
            samplerate=sample_rate,
            channels=1,
            dtype='float32'
        )
        sd.wait()
        
        audio_int16 = (audio_data * 32767).astype(np.int16)
        return audio_int16, sample_rate
    except KeyboardInterrupt:
        print("\n✓ Stopped")
        return None

def play_audio_file(filepath):
    """Play audio file"""
    if not AUDIO_AVAILABLE:
        return False
    try:
        audio_data, sample_rate = sf.read(filepath)
        sd.play(audio_data, samplerate=sample_rate)
        sd.wait()
        return True
    except Exception as e:
        print(f"Playback error: {e}")
        return False

def main():
    print("=" * 70)
    print("Voice Conversation Demo - Speak to the Bot!")
    print("=" * 70)
    print("\nInitializing...")
    
    # Initialize
    try:
        manager = VoiceConversationManager(
            use_ai_fallback=True,
            ai_provider="gemini",
            auto_route_languages=True
        )
        print("✓ Ready!\n")
    except Exception as e:
        print(f"✗ Error: {e}")
        return
    
    # Get first listing
    listings = manager.kb.get_all_listings()
    if listings:
        property_id = listings[0].property_id
        print(f"Using property: {listings[0].title}")
        print(f"Property ID: {property_id}\n")
    else:
        property_id = None
        print("Using general knowledge base\n")
    
    print("=" * 70)
    print("CONVERSATION MODE")
    print("=" * 70)
    print("\nInstructions:")
    print("  - When you see '🎤 Recording...', speak your question")
    print("  - Bot will transcribe, find answer, and speak back")
    print("  - Press Ctrl+C to quit\n")
    
    turn = 0
    
    while True:
        try:
            turn += 1
            print(f"\n{'='*70}")
            print(f"Turn {turn}")
            print(f"{'='*70}\n")
            
            # Record
            recording = record_audio(duration=5, sample_rate=24000)
            if recording is None:
                continue
            
            audio_data, sample_rate = recording
            
            # Save to temp file
            with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
                temp_audio = tmp.name
                sf.write(temp_audio, audio_data, sample_rate)
            
            try:
                # Process
                print("\n🤖 Processing...")
                result = manager.process_voice_message(
                    temp_audio,
                    property_id=property_id,
                    language="en"
                )
                
                # Show transcription
                print(f"\n👤 You: {result['transcribed_text']}")
                print(f"\n🤖 Bot: {result['response_text']}")
                print(f"   Confidence: {result['confidence']:.2f}")
                print(f"   Source: {result['source']}")
                
                # Play response
                print("\n🔊 Playing response...\n")
                with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
                    tmp.write(result['response_audio'])
                    response_audio = tmp.name
                
                play_audio_file(response_audio)
                os.unlink(response_audio)
                
            except Exception as e:
                print(f"✗ Error: {e}")
                import traceback
                traceback.print_exc()
            finally:
                try:
                    os.unlink(temp_audio)
                except:
                    pass
            
            # Small pause before next turn
            time.sleep(1)
            
        except KeyboardInterrupt:
            print("\n\n👋 Conversation ended. Goodbye!")
            break
        except Exception as e:
            print(f"\n✗ Error: {e}")
            continue
    
    print(f"\n{'='*70}")
    print(f"Total turns: {turn}")
    print(f"{'='*70}\n")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n👋 Demo interrupted. Goodbye!")
    except Exception as e:
        print(f"\n✗ Error: {e}")
        import traceback
        traceback.print_exc()


