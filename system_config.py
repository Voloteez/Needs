"""
System Configuration
Central config for resource management, model cache, and paths
Standalone version for Needs repository
"""
import os
from pathlib import Path

# Base directory (this repository root)
REPO_ROOT = Path(__file__).parent

# Model cache directory (can be moved to external drive)
# Set MODEL_CACHE_ROOT env var to use external drive (e.g., D:\models)
MODEL_CACHE_ROOT = Path(os.getenv(
    "MODEL_CACHE_ROOT", 
    str(REPO_ROOT / ".cache" / "models")
))
MODEL_CACHE_ROOT.mkdir(parents=True, exist_ok=True)

# Resource settings (to prevent crashes)
RESOURCE_CONFIG = {
    # Force CPU to reduce power usage
    "use_gpu": False,
    
    # Memory limits (MB)
    "max_memory_mb": 2048,  # Limit to 2GB RAM for models
    
    # Batch sizes (smaller = less memory)
    "batch_size": 1,
    "audio_chunk_size": 16000,  # samples
    
    # Quality vs Performance
    "enable_optimization": True,  # Use optimizations to reduce memory
    "low_memory_mode": True,  # Trade quality for lower memory
    
    # Model cache
    "model_cache_dir": str(MODEL_CACHE_ROOT),
    
    # Cache HuggingFace models here
    "hf_cache_dir": str(MODEL_CACHE_ROOT / "huggingface"),
}

# Paths - These are optional dependencies for knowledge base/chatbot
# If you want to use the knowledge base, set these paths appropriately
# Otherwise, the voice bot will work with AI fallback only
PATHS = {
    "voice_bot": REPO_ROOT,
    "data": REPO_ROOT / "data",  # Optional: for knowledge base data
    "responder": REPO_ROOT / "responder",  # Optional: for chatbot responder
    "chatbot_answers": REPO_ROOT / "chatbot-answers",  # Optional: for answer manager
    "knowledge_base": REPO_ROOT / "data" / "hosts",  # Optional: for knowledge base
}

# Ensure directories exist (only create if they don't exist, don't fail if can't create)
for path in PATHS.values():
    try:
        path.mkdir(parents=True, exist_ok=True)
    except Exception:
        pass  # Directory creation is optional

# API endpoints (for UI connection)
API_ENDPOINTS = {
    "voice_conversation": "http://localhost:5002",
    "voice_api": "http://localhost:5001",
    "chatbot": "http://localhost:5000",
}
