"""
Chatbot Answer Manager - Manages answers organized by categories and listings
"""
import json
import os
from pathlib import Path
from typing import List, Dict, Any, Optional
from datetime import datetime
from dataclasses import dataclass, asdict
import uuid


@dataclass
class ChatbotAnswer:
    """Represents a chatbot answer"""
    id: str
    category: str
    priority: int = 5
    keywords: List[str] = None
    question_patterns: List[str] = None
    scope: str = "listing"  # "listing" | "host" | "template"
    listing_id: Optional[str] = None
    host_name: str = ""
    title: str = ""
    answer: str = ""
    short_answer: Optional[str] = None
    attachments: List[Dict[str, Any]] = None
    is_active: bool = True
    created_at: str = None
    updated_at: str = None

    def __post_init__(self):
        if self.keywords is None:
            self.keywords = []
        if self.question_patterns is None:
            self.question_patterns = []
        if self.attachments is None:
            self.attachments = []
        if self.created_at is None:
            self.created_at = datetime.now().isoformat()
        if self.updated_at is None:
            self.updated_at = datetime.now().isoformat()
        if not self.short_answer:
            self.short_answer = self.answer[:200] + "..." if len(self.answer) > 200 else self.answer

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary"""
        data = asdict(self)
        # Remove None values
        return {k: v for k, v in data.items() if v is not None}


class AnswerManager:
    """Manages chatbot answers organized by categories and listings"""

    CATEGORIES = [
        "access",      # Check-in, keys, entry
        "wifi",        # WiFi credentials, troubleshooting
        "amenities",   # Amenities usage and info
        "checkout",    # Checkout procedures
        "rules",       # House rules and policies
        "location",    # Address, directions
        "parking",     # Parking information
        "general"      # General FAQ
    ]

    def __init__(self, base_dir: str = None):
        """
        Initialize the answer manager
        
        Args:
            base_dir: Base directory for chatbot answers. If None, uses default relative path
        """
        if base_dir is None:
            script_dir = Path(__file__).parent
            self.base_dir = script_dir
        else:
            self.base_dir = Path(base_dir)

        # Create directory structure
        self.categories_dir = self.base_dir / "categories"
        self.listings_dir = self.base_dir / "listings"
        self.templates_dir = self.base_dir / "templates"

        for dir_path in [self.categories_dir, self.listings_dir, self.templates_dir]:
            dir_path.mkdir(parents=True, exist_ok=True)

        self.answers: Dict[str, List[ChatbotAnswer]] = {}  # category -> answers
        self._load_all_answers()

    def _load_all_answers(self):
        """Load all answers from files"""
        # Load category-based answers
        for category in self.CATEGORIES:
            category_file = self.categories_dir / f"{category}.json"
            if category_file.exists():
                self.answers[category] = self._load_answers_from_file(category_file)
            else:
                self.answers[category] = []

        # Load listing-specific answers
        if self.listings_dir.exists():
            for host_dir in self.listings_dir.iterdir():
                if host_dir.is_dir():
                    for listing_file in host_dir.glob("*.json"):
                        listing_answers = self._load_answers_from_file(listing_file)
                        # Merge into appropriate categories
                        for answer in listing_answers:
                            category = answer.category
                            if category not in self.answers:
                                self.answers[category] = []
                            self.answers[category].append(answer)

    def _load_answers_from_file(self, file_path: Path) -> List[ChatbotAnswer]:
        """Load answers from a JSON file"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                if isinstance(data, list):
                    return [ChatbotAnswer(**item) for item in data]
                elif isinstance(data, dict) and 'answers' in data:
                    return [ChatbotAnswer(**item) for item in data['answers']]
                else:
                    return []
        except Exception as e:
            print(f"Warning: Failed to load answers from {file_path}: {e}")
            return []

    def _save_answers_to_file(self, file_path: Path, answers: List[ChatbotAnswer]):
        """Save answers to a JSON file"""
        file_path.parent.mkdir(parents=True, exist_ok=True)
        data = [answer.to_dict() for answer in answers]
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

    def add_answer(self, answer: ChatbotAnswer, save: bool = True) -> str:
        """
        Add a new answer
        
        Args:
            answer: The answer to add
            save: Whether to save to file immediately
        
        Returns:
            Answer ID
        """
        if not answer.id:
            answer.id = str(uuid.uuid4())

        answer.updated_at = datetime.now().isoformat()

        # Add to in-memory cache
        category = answer.category
        if category not in self.answers:
            self.answers[category] = []
        self.answers[category].append(answer)

        # Save to appropriate file
        if save:
            if answer.scope == "template":
                file_path = self.templates_dir / f"{category}.json"
            elif answer.scope == "host":
                file_path = self.categories_dir / f"{category}.json"
            else:  # listing
                listing_dir = self.listings_dir / answer.host_name
                file_path = listing_dir / f"{answer.listing_id}.json"

            # Load existing answers, add new one, save
            existing = self._load_answers_from_file(file_path)
            existing.append(answer)
            self._save_answers_to_file(file_path, existing)

        return answer.id

    def get_answers(self, category: str = None, listing_id: str = None, 
                   host_name: str = None, scope: str = None) -> List[ChatbotAnswer]:
        """
        Get answers with optional filters
        
        Args:
            category: Filter by category
            listing_id: Filter by listing ID
            host_name: Filter by host name
            scope: Filter by scope (listing, host, template)
        
        Returns:
            List of matching answers
        """
        results = []
        
        categories_to_search = [category] if category else self.CATEGORIES
        
        for cat in categories_to_search:
            if cat not in self.answers:
                continue
            
            for answer in self.answers[cat]:
                if not answer.is_active:
                    continue
                
                # Apply filters
                if listing_id and answer.listing_id != listing_id:
                    continue
                if host_name and answer.host_name != host_name:
                    continue
                if scope and answer.scope != scope:
                    continue
                
                results.append(answer)
        
        return results

    def find_best_answer(self, query: str, listing_id: str = None, 
                        host_name: str = None) -> Optional[ChatbotAnswer]:
        """
        Find the best matching answer for a query
        
        Args:
            query: User's question/query
            listing_id: Optional listing ID to prioritize listing-specific answers
            host_name: Optional host name
        
        Returns:
            Best matching answer or None
        """
        query_lower = query.lower()
        candidates = []

        # Get all relevant answers
        answers = self.get_answers(listing_id=listing_id, host_name=host_name)

        # Score each answer
        for answer in answers:
            score = 0

            # Check keywords
            for keyword in answer.keywords:
                if keyword.lower() in query_lower:
                    score += 2

            # Check question patterns
            for pattern in answer.question_patterns:
                if pattern.lower() in query_lower:
                    score += 5

            # Check category keywords
            category_keywords = {
                "access": ["check-in", "checkin", "key", "code", "entry", "arrival"],
                "wifi": ["wifi", "wi-fi", "internet", "network", "password"],
                "amenities": ["amenity", "feature", "grill", "pool", "kitchen"],
                "checkout": ["check-out", "checkout", "leave", "departure"],
                "rules": ["rule", "policy", "quiet", "hours", "pet"],
                "location": ["address", "location", "where", "directions"],
                "parking": ["parking", "park", "car", "vehicle"],
            }
            if answer.category in category_keywords:
                for keyword in category_keywords[answer.category]:
                    if keyword in query_lower:
                        score += 3
                        break

            # Priority boost
            score += answer.priority

            # Scope priority: listing > host > template
            if answer.scope == "listing" and answer.listing_id == listing_id:
                score += 10
            elif answer.scope == "host":
                score += 5

            if score > 0:
                candidates.append((score, answer))

        if not candidates:
            return None

        # Sort by score and return best match
        candidates.sort(key=lambda x: x[0], reverse=True)
        return candidates[0][1]

    def update_answer(self, answer_id: str, updates: Dict[str, Any]) -> bool:
        """Update an existing answer"""
        answer = self.get_answer_by_id(answer_id)
        if not answer:
            return False

        # Update fields
        for key, value in updates.items():
            if hasattr(answer, key):
                setattr(answer, key, value)

        answer.updated_at = datetime.now().isoformat()

        # Re-save to file
        # TODO: Implement file update logic
        return True

    def get_answer_by_id(self, answer_id: str) -> Optional[ChatbotAnswer]:
        """Get an answer by its ID"""
        for category in self.CATEGORIES:
            for answer in self.get_answers(category=category):
                if answer.id == answer_id:
                    return answer
        return None

    def delete_answer(self, answer_id: str) -> bool:
        """Delete an answer"""
        # TODO: Implement deletion logic
        return True

    def import_from_question_answer(self, listing_id: str, host_name: str, 
                                   question: Dict[str, Any], answer_text: str):
        """
        Import an answer from a question that has been answered
        
        Args:
            listing_id: Listing ID
            host_name: Host name
            question: Question dictionary from questions.json
            answer_text: The answer text
        """
        # Map question category to answer category
        category_map = {
            "Access": "access",
            "WiFi": "wifi",
            "Amenities": "amenities",
            "Checkout": "checkout",
            "Rules": "rules",
            "Location": "location",
            "Parking": "parking",
        }
        
        category = category_map.get(question.get("category", ""), "general")
        
        # Extract keywords from question
        question_text = question.get("question", "")
        keywords = question_text.lower().split()[:5]  # First 5 words as keywords
        
        # Create answer
        answer = ChatbotAnswer(
            id=str(uuid.uuid4()),
            category=category,
            priority=9 if question.get("priority") == "Critical" else 7,
            keywords=keywords,
            question_patterns=[question_text.lower()],
            scope="listing",
            listing_id=listing_id,
            host_name=host_name,
            title=question_text[:100],
            answer=answer_text,
            short_answer=answer_text[:200] + "..." if len(answer_text) > 200 else answer_text
        )
        
        return self.add_answer(answer)

