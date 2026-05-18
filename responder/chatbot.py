"""
Chatbot Responder - Answers customer questions using the knowledge base
"""
import re
from typing import List, Dict, Any, Optional, Tuple
from knowledge_base import KnowledgeBase, ListingKnowledge


class ChatbotResponder:
    """Chatbot that answers questions based on listing knowledge"""
    
    def __init__(self, knowledge_base: KnowledgeBase):
        self.kb = knowledge_base
    
    def find_relevant_questions(self, user_query: str, listing: ListingKnowledge) -> List[Dict[str, Any]]:
        """
        Find questions in the knowledge base that are relevant to the user's query
        Uses keyword matching and category detection
        """
        query_lower = user_query.lower()
        relevant = []
        
        # Keywords that map to categories
        category_keywords = {
            'access': ['check-in', 'checkin', 'key', 'door', 'code', 'entry', 'arrival', 'lockbox', 'keypad'],
            'wifi': ['wifi', 'wi-fi', 'internet', 'network', 'password', 'connection'],
            'amenities': ['grill', 'bbq', 'parking', 'pool', 'hot tub', 'fireplace', 'kitchen', 'tv'],
            'checkout': ['check-out', 'checkout', 'leave', 'departure', 'key return', 'trash'],
            'location': ['address', 'location', 'where', 'directions', 'neighborhood'],
            'rules': ['rules', 'quiet', 'hours', 'pets', 'smoking', 'party'],
        }
        
        # Detect category from query
        detected_categories = []
        for category, keywords in category_keywords.items():
            if any(keyword in query_lower for keyword in keywords):
                detected_categories.append(category)
        
        # Score each question based on relevance
        scored_questions = []
        for question in listing.questions:
            score = 0
            question_text = question.get('question', '').lower()
            category = question.get('category', '').lower()
            
            # Category match
            if category in detected_categories:
                score += 5
            
            # Keyword matching in question text
            query_words = set(query_lower.split())
            question_words = set(question_text.split())
            common_words = query_words.intersection(question_words)
            score += len(common_words) * 2
            
            # Direct phrase matching
            if any(word in question_text for word in query_lower.split() if len(word) > 3):
                score += 3
            
            if score > 0:
                scored_questions.append((score, question))
        
        # Sort by score and return top matches
        scored_questions.sort(key=lambda x: x[0], reverse=True)
        return [q[1] for q in scored_questions[:5]]
    
    def answer_from_details(self, user_query: str, listing: ListingKnowledge) -> Optional[str]:
        """
        Try to answer the question directly from listing details
        """
        query_lower = user_query.lower()
        
        # Check-in questions
        if any(word in query_lower for word in ['check-in', 'checkin', 'how to get in', 'key']):
            if listing.check_in_instructions:
                return listing.check_in_instructions
            # Look for check-in info in description
            if 'check' in listing.description.lower() and 'in' in listing.description.lower():
                # Extract relevant part
                desc_lower = listing.description.lower()
                check_in_idx = desc_lower.find('check')
                if check_in_idx != -1:
                    snippet = listing.description[max(0, check_in_idx-50):check_in_idx+200]
                    return snippet
        
        # WiFi questions
        if any(word in query_lower for word in ['wifi', 'wi-fi', 'internet', 'password']):
            # Check if WiFi is mentioned but password not provided (this is what questions.json tracks)
            if 'wifi' in [a.lower() for a in listing.amenities]:
                # This would be in the questions, not details (since it's missing)
                return "WiFi is available. Please check the host's information or contact them for the network name and password."
        
        # Address/location questions
        if any(word in query_lower for word in ['address', 'location', 'where', 'directions']):
            location = listing.location
            if location.get('address'):
                return f"The address is: {location['address']}"
            elif location.get('neighborhood'):
                return f"Located in: {location['neighborhood']}"
            elif location.get('coordinates'):
                coords = location['coordinates']
                return f"Coordinates: {coords.get('latitude')}, {coords.get('longitude')}"
        
        # Amenities questions
        if any(word in query_lower for word in ['amenities', 'what is included', 'features']):
            if listing.amenities:
                return f"The property includes: {', '.join(listing.amenities[:10])}"
        
        # House rules
        if any(word in query_lower for word in ['rules', 'pets', 'smoking', 'quiet']):
            if listing.house_rules:
                return '\n'.join(listing.house_rules)
        
        return None
    
    def generate_response(self, user_query: str, property_id: str = None) -> Dict[str, Any]:
        """
        Generate a response to a user query
        
        Args:
            user_query: The customer's question
            property_id: Optional property ID to focus the search
        
        Returns:
            Dictionary with response, confidence, and source information
        """
        # If property ID is specified, focus on that listing
        if property_id:
            listing = self.kb.get_listing(property_id)
            if not listing:
                return {
                    'response': f"Sorry, I couldn't find listing {property_id}.",
                    'confidence': 0,
                    'source': 'error',
                    'listing_id': property_id
                }
            listings_to_search = [listing]
        else:
            # Search all listings for relevant ones
            listings_to_search = self.kb.search_listings(user_query)
            if not listings_to_search:
                # If no matches, use first listing as default (or all)
                listings_to_search = self.kb.get_all_listings()[:1]
        
        # First, check for answered questions in the knowledge base (highest priority)
        for listing in listings_to_search:
            relevant_questions = self.find_relevant_questions(user_query, listing)
            # Check if any relevant question has an answer
            for question in relevant_questions:
                if question.get('answered') and question.get('answer'):
                    # Found an answered question that matches!
                    return {
                        'response': question.get('answer'),
                        'confidence': 0.95,
                        'source': 'answered_question',
                        'listing_id': listing.property_id,
                        'listing_title': listing.title,
                        'matched_question': question
                    }
        
        # Try to answer from listing details second
        for listing in listings_to_search:
            direct_answer = self.answer_from_details(user_query, listing)
            if direct_answer:
                return {
                    'response': direct_answer,
                    'confidence': 0.7,
                    'source': 'listing_details',
                    'listing_id': listing.property_id,
                    'listing_title': listing.title
                }
        
        # Find relevant questions from the knowledge base (unanswered)
        best_match = None
        best_score = 0
        
        for listing in listings_to_search:
            relevant_questions = self.find_relevant_questions(user_query, listing)
            if relevant_questions:
                # Use the most relevant question's suggestions or reason
                top_question = relevant_questions[0]
                suggestions = top_question.get('suggestions', [])
                reason = top_question.get('reason', '')
                question_text = top_question.get('question', '')
                
                # Generate response based on question data
                if suggestions:
                    response = f"Based on our knowledge base, {question_text}\n\nSuggested answer: {suggestions[0]}"
                elif reason:
                    response = f"Regarding your question about '{user_query}', {question_text}\n\nReason: {reason}"
                else:
                    response = f"{question_text}\n\nPlease contact the host for detailed information."
                
                score = len(relevant_questions)  # More matches = higher confidence
                
                if score > best_score:
                    best_score = score
                    best_match = {
                        'response': response,
                        'confidence': min(0.9, 0.5 + score * 0.1),
                        'source': 'knowledge_base_questions',
                        'listing_id': listing.property_id,
                        'listing_title': listing.title,
                        'matched_question': top_question
                    }
        
        # If we found a match, return it
        if best_match:
            return best_match
        
        # Fallback response
        listing = listings_to_search[0] if listings_to_search else None
        return {
            'response': "I'm sorry, I couldn't find specific information about that in our knowledge base. "
                       "Please contact the host directly for assistance, or try rephrasing your question.",
            'confidence': 0.3,
            'source': 'fallback',
            'listing_id': listing.property_id if listing else None,
            'listing_title': listing.title if listing else None
        }
    
    def chat(self, message: str, context: Dict[str, Any] = None) -> str:
        """
        Simple chat interface - returns just the response text
        """
        if context is None:
            context = {}
        
        property_id = context.get('property_id')
        result = self.generate_response(message, property_id)
        return result['response']



