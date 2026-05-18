"""
Knowledge Base Loader - Loads all listing data and questions into a searchable format
"""
import json
import os
from pathlib import Path
from typing import List, Dict, Any, Optional
from dataclasses import dataclass


@dataclass
class ListingKnowledge:
    """Represents all knowledge about a single listing"""
    property_id: str
    url: str
    title: str
    description: str
    amenities: List[str]
    house_rules: List[str]
    check_in_instructions: str
    location: Dict[str, Any]
    questions: List[Dict[str, Any]]
    details: Dict[str, Any]
    summary: Dict[str, Any]


class KnowledgeBase:
    """Manages the knowledge base of all listings"""
    
    def __init__(self, data_dir: str = None):
        """
        Initialize the knowledge base
        
        Args:
            data_dir: Path to the data directory. If None, uses default relative path
        """
        if data_dir is None:
            # Default to data directory relative to this file
            script_dir = Path(__file__).parent
            self.data_dir = script_dir.parent / "data" / "hosts"
        else:
            self.data_dir = Path(data_dir)
        
        self.listings: Dict[str, ListingKnowledge] = {}
        self._load_all_listings()
    
    def _load_all_listings(self):
        """Load all listings from the data directory"""
        if not self.data_dir.exists():
            raise FileNotFoundError(f"Data directory not found: {self.data_dir}")
        
        # Walk through all host directories
        for host_dir in self.data_dir.iterdir():
            if not host_dir.is_dir():
                continue
            
            listings_dir = host_dir / "listings"
            if not listings_dir.exists():
                continue
            
            # Load each listing
            for listing_dir in listings_dir.iterdir():
                if not listing_dir.is_dir() or not listing_dir.name.startswith("listing-"):
                    continue
                
                try:
                    listing = self._load_listing(listing_dir)
                    if listing:
                        self.listings[listing.property_id] = listing
                except Exception as e:
                    print(f"Warning: Failed to load listing from {listing_dir}: {e}")
                    continue
    
    def _load_listing(self, listing_dir: Path) -> Optional[ListingKnowledge]:
        """Load a single listing from its directory"""
        details_file = listing_dir / "details.json"
        questions_file = listing_dir / "questions.json"
        summary_file = listing_dir / "summary.json"
        
        if not details_file.exists() or not questions_file.exists():
            return None
        
        # Load details
        with open(details_file, 'r', encoding='utf-8') as f:
            details = json.load(f)
        
        # Load questions
        with open(questions_file, 'r', encoding='utf-8') as f:
            questions_data = json.load(f)
        
        # Load summary if available
        summary = {}
        if summary_file.exists():
            with open(summary_file, 'r', encoding='utf-8') as f:
                summary = json.load(f)
        
        # Extract property ID
        property_id = details.get('propertyId', summary.get('roomId', listing_dir.name.split('-')[-1]))
        
        # Create ListingKnowledge object
        return ListingKnowledge(
            property_id=str(property_id),
            url=details.get('url', ''),
            title=details.get('title', ''),
            description=details.get('description', ''),
            amenities=details.get('amenities', []),
            house_rules=details.get('houseRules', []),
            check_in_instructions=details.get('checkInInstructions', ''),
            location=details.get('location', {}),
            questions=questions_data.get('questions', []),
            details=details,
            summary=summary
        )
    
    def get_listing(self, property_id: str) -> Optional[ListingKnowledge]:
        """Get a specific listing by property ID"""
        return self.listings.get(property_id)
    
    def get_all_listings(self) -> List[ListingKnowledge]:
        """Get all listings"""
        return list(self.listings.values())
    
    def search_listings(self, query: str) -> List[ListingKnowledge]:
        """
        Search listings by title or description
        Simple keyword matching (can be enhanced with semantic search)
        """
        query_lower = query.lower()
        results = []
        
        for listing in self.listings.values():
            # Simple keyword matching
            if (query_lower in listing.title.lower() or 
                query_lower in listing.description.lower() or
                query_lower in listing.property_id):
                results.append(listing)
        
        return results
    
    def get_statistics(self) -> Dict[str, Any]:
        """Get statistics about the knowledge base"""
        total_questions = sum(len(listing.questions) for listing in self.listings.values())
        
        # Count questions by category
        categories = {}
        for listing in self.listings.values():
            for question in listing.questions:
                cat = question.get('category', 'Unknown')
                categories[cat] = categories.get(cat, 0) + 1
        
        return {
            'total_listings': len(self.listings),
            'total_questions': total_questions,
            'questions_by_category': categories,
            'listings': [listing.property_id for listing in self.listings.values()]
        }



