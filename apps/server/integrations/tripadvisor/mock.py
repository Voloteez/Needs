"""Mock TripAdvisor Client."""

import random


class MockTripAdvisorClient:
    async def get_ratings(self, place_name: str, lat: float, lng: float) -> dict | None:
        return {
            "rating": round(random.uniform(3.5, 5.0), 1),
            "review_count": random.randint(50, 500),
            "tripadvisor_url": f"https://tripadvisor.com/mock/{place_name.replace(' ', '_')}",
        }
