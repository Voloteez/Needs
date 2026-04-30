"""
Interactive Voice Conversation Demo
Speak to the bot and get voice responses in real-time
"""
import sys
import os
from pathlib import Path
import tempfile
import time

# Fix Unicode encoding for Windows console
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

# Add paths
sys.path.insert(0, str(Path(__file__).parent))
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
from voice_conversation import VoiceConversationManager

# For audio recording and playback
try:
    import sounddevice as sd
    import soundfile as sf
    AUDIO_AVAILABLE = True
except ImportError:
    AUDIO_AVAILABLE = False
    print("⚠ sounddevice/soundfile not installed. Install with: pip install sounddevice soundfile")

def record_audio(duration=5, sample_rate=24000):
    """Record audio from microphone"""
    if not AUDIO_AVAILABLE:
        print("Audio recording not available. Install sounddevice and soundfile.")
        return None
    
    print(f"\n🎤 Recording... (speak now, {duration} seconds)")
    print("   (or press Ctrl+C to stop early)\n")
    
    try:
        audio_data = sd.rec(
            int(duration * sample_rate),
            samplerate=sample_rate,
            channels=1,
            dtype='float32'
        )
        sd.wait()  # Wait until recording is finished
        
        # Convert to int16 for saving
        import numpy as np
        audio_int16 = (audio_data * 32767).astype(np.int16)
        
        return audio_int16, sample_rate
    except KeyboardInterrupt:
        print("\n✓ Recording stopped")
        return None
    except Exception as e:
        print(f"Recording error: {e}")
        return None

def save_audio(audio_data, sample_rate, filepath):
    """Save audio to file"""
    if not AUDIO_AVAILABLE:
        return False
    
    try:
        sf.write(filepath, audio_data, sample_rate)
        return True
    except Exception as e:
        print(f"Error saving audio: {e}")
        return False

def play_audio(audio_data, sample_rate):
    """Play audio through speakers"""
    if not AUDIO_AVAILABLE:
        return False
    
    try:
        print("🔊 Playing response...\n")
        sd.play(audio_data, samplerate=sample_rate)
        sd.wait()  # Wait until playback is finished
        return True
    except Exception as e:
        print(f"Playback error: {e}")
        return False

def play_audio_file(filepath):
    """Play audio from file"""
    if not AUDIO_AVAILABLE:
        print("Audio playback not available. Install sounddevice and soundfile.")
        return False
    
    try:
        audio_data, sample_rate = sf.read(filepath)
        return play_audio(audio_data, sample_rate)
    except Exception as e:
        print(f"Error playing audio file: {e}")
        return False

def demo_conversation():
    """Interactive voice conversation demo"""
    print("=" * 70)
    print("Voice Conversation Demo - Interactive Call Bot")
    print("=" * 70)
    print("\nThis demo lets you speak with the AI assistant!")
    print("The bot uses:")
    print("  - Knowledge base (answered questions)")
    print("  - AI fallback (Gemini) when needed")
    print("  - Voice responses in your language\n")
    
    # Initialize conversation manager
    print("Initializing voice conversation system...")
    try:
        manager = VoiceConversationManager(
            use_ai_fallback=True,
            ai_provider="gemini",
            auto_route_languages=True
        )
        print("✓ System ready!\n")
    except Exception as e:
        print(f"✗ Failed to initialize: {e}")
        print("\nMake sure:")
        print("  1. Knowledge base is available (data/hosts/)")
        print("  2. Dependencies are installed: pip install -r requirements.txt")
        return
    
    # Get available languages
    langs = manager.get_available_languages()
    print(f"Available languages:")
    print(f"  STT: {', '.join(langs.get('stt', []))}")
    print(f"  TTS: {len(langs.get('tts', {}))} providers with automatic routing\n")
    
    # Get property info
    listings = manager.kb.get_all_listings()
    try:
        print("Enter property ID (or press Enter to use first available):")
        property_id = input("> ").strip()
    except (EOFError, KeyboardInterrupt):
        # Non-interactive mode - use default
        property_id = ""
    
    if not property_id:
        # Get first available listing
        if listings:
            property_id = listings[0].property_id
            print(f"Using property: {property_id} ({listings[0].title})")
        else:
            property_id = None
            print("No listings found, using general knowledge base")
    
    print("\n" + "=" * 70)
    print("CONVERSATION STARTED")
    print("=" * 70)
    print("\nInstructions:")
    print("  - Speak when you see '🎤 Recording...'")
    print("  - Wait for the bot's response")
    print("  - Type 'quit' or 'exit' to end")
    print("  - Type 'help' for more options\n")
    
    conversation_count = 0
    
    while True:
        try:
            # Ask for input method
            print("\n" + "-" * 70)
            print(f"Turn {conversation_count + 1}")
            print("-" * 70)
            print("Choose input method:")
            print("  1. Record from microphone (speak)")
            print("  2. Type text message")
            print("  3. Quit")
            
            try:
                choice = input("\nChoice (1/2/3): ").strip()
            except (EOFError, KeyboardInterrupt):
                print("\n\n👋 Ending conversation. Goodbye!")
                break
            
            if choice == "3" or choice.lower() in ["quit", "exit", "q"]:
                print("\n👋 Ending conversation. Goodbye!")
                break
            
            elif choice == "2":
                # Text input
                try:
                    user_text = input("\n💬 Your message: ").strip()
                except (EOFError, KeyboardInterrupt):
                    print("\n\n👋 Ending conversation. Goodbye!")
                    break
                if not user_text or user_text.lower() in ["quit", "exit", "q"]:
                    break
                
                # Process text directly (skip STT)
                print("\n🤖 Processing...")
                response_data = manager.chatbot.generate_response(
                    user_text,
                    property_id=property_id
                )
                
                response_text = response_data.get('response', '')
                confidence = response_data.get('confidence', 0.0)
                source = response_data.get('source', 'unknown')
                
                # AI fallback if needed
                if confidence < 0.6 and manager.use_ai_fallback:
                    print("Low confidence, trying AI fallback...")
                    ai_response = manager._get_ai_response(
                        user_text,
                        context={
                            'listing_info': response_data.get('listing_title', ''),
                            'property_id': property_id
                        }
                    )
                    if ai_response:
                        response_text = ai_response
                        source = f"{source}_ai_fallback"
                
                print(f"\n🤖 Bot: {response_text}")
                print(f"   [Confidence: {confidence:.2f}, Source: {source}]")
                
                # Generate and play audio
                print("\n🔊 Generating speech...")
                try:
                    audio_response = manager.tts_manager.synthesize(
                        response_text,
                        language="en"
                    )
                    
                    # Save to temp file and play
                    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
                        tmp.write(audio_response)
                        tmp_path = tmp.name
                    
                    play_audio_file(tmp_path)
                    os.unlink(tmp_path)
                except Exception as e:
                    print(f"⚠ Could not play audio: {e}")
                    print("   (Text response shown above)")
                
                conversation_count += 1
                
            elif choice == "1" or choice == "":
                # Voice input
                if not AUDIO_AVAILABLE:
                    print("⚠ Audio recording not available. Use option 2 for text input.")
                    print("   Install: pip install sounddevice soundfile")
                    continue
                
                # Record audio
                recording = record_audio(duration=5, sample_rate=24000)
                if recording is None:
                    continue
                
                audio_data, sample_rate = recording
                
                # Save to temp file
                with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
                    temp_audio = tmp.name
                    save_audio(audio_data, sample_rate, temp_audio)
                
                try:
                    # Process voice message
                    print("\n🤖 Processing your question...")
                    result = manager.process_voice_message(
                        temp_audio,
                        property_id=property_id,
                        language="en"
                    )
                    
                    # Show results
                    print(f"\n👤 You said: {result['transcribed_text']}")
                    print(f"\n🤖 Bot: {result['response_text']}")
                    print(f"   [Confidence: {result['confidence']:.2f}, Source: {result['source']}]")
                    
                    if result.get('requires_escalation'):
                        print("   ⚠ This query will be escalated to the host.")
                    
                    # Play response audio
                    print("\n🔊 Playing response...")
                    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
                        tmp.write(result['response_audio'])
                        response_audio_path = tmp.name
                    
                    play_audio_file(response_audio_path)
                    os.unlink(response_audio_path)
                    
                    conversation_count += 1
                    
                except Exception as e:
                    print(f"✗ Error processing voice: {e}")
                    import traceback
                    traceback.print_exc()
                finally:
                    # Clean up
                    try:
                        os.unlink(temp_audio)
                    except:
                        pass
            
            elif choice.lower() == "help":
                print("\nHelp:")
                print("  1 - Record from microphone (speak your question)")
                print("  2 - Type your question as text")
                print("  3 - Quit the conversation")
                print("\nThe bot will:")
                print("  - Answer from knowledge base when available")
                print("  - Use AI (Gemini) for questions not in knowledge base")
                print("  - Respond with voice in your language")
            
            else:
                print("Invalid choice. Please enter 1, 2, or 3.")
        
        except KeyboardInterrupt:
            print("\n\n👋 Conversation interrupted. Goodbye!")
            break
        except Exception as e:
            print(f"\n✗ Error: {e}")
            import traceback
            traceback.print_exc()
            continue
    
    print(f"\n{'='*70}")
    print(f"Conversation ended. Total turns: {conversation_count}")
    print(f"{'='*70}\n")

if __name__ == "__main__":
    try:
        demo_conversation()
    except KeyboardInterrupt:
        print("\n\n👋 Demo interrupted. Goodbye!")
    except Exception as e:
        print(f"\n✗ Fatal error: {e}")
        import traceback
        traceback.print_exc()

