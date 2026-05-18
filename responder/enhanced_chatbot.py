"""
Enhanced Chatbot - Uses the Answer Management System for better responses
"""
import sys
from pathlib import Path
from typing import Dict, Any, Optional

# Add chatbot-answers to path
answers_dir = Path(__file__).parent.parent / "chatbot-answers"
sys.path.insert(0, str(answers_dir.parent))

from answer_manager import AnswerManager
from chatbot import ChatbotResponder
from knowledge_base import KnowledgeBase


class EnhancedChatbotResponder(ChatbotResponder):
    """Enhanced chatbot that uses the Answer Management System"""
    
    def __init__(self, knowledge_base: KnowledgeBase, answer_manager: AnswerManager = None):
        super().__init__(knowledge_base)
        
        if answer_manager is None:
            self.answer_manager = AnswerManager()
        else:
            self.answer_manager = answer_manager
    
    def generate_response(self, user_query: str, property_id: str = None, 
                         host_name: str = None) -> Dict[str, Any]:
        """
        Generate a response using the Answer Management System
        
        Args:
            user_query: The customer's question
            property_id: Optional property ID
            host_name: Optional host name
        
        Returns:
            Dictionary with response, confidence, and source information
        """
        # Get listing info if property_id provided
        if property_id:
            listing = self.kb.get_listing(property_id)
            if listing:
                # Extract host name from listing path if not provided
                if not host_name:
                    # Try to extract from listing data
                    host_name = listing.summary.get('hostName', '')
        
        # First, try to find answer in Answer Management System
        managed_answer = self.answer_manager.find_best_answer(
            query=user_query,
            listing_id=property_id,
            host_name=host_name
        )
        
        if managed_answer:
            return {
                'response': managed_answer.answer,
                'confidence': 0.95,
                'source': 'managed_answer',
                'listing_id': property_id,
                'host_name': host_name,
                'answer_id': managed_answer.id,
                'category': managed_answer.category,
                'title': managed_answer.title
            }
        
        # Fall back to original chatbot behavior
        return super().generate_response(user_query, property_id)


if __name__ == "__main__":
    # Example usage
    kb = KnowledgeBase()
    chatbot = EnhancedChatbotResponder(kb)
    
    result = chatbot.generate_response(
        "What's the WiFi password?",
        property_id="807159935522712902"
    )
    
    print(f"Response: {result['response']}")
    print(f"Source: {result['source']}")
    print(f"Confidence: {result['confidence']}")

