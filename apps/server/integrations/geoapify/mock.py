"""Mock Geoapify Client."""


class MockGeoapifyClient:
    async def geocode(self, address: str) -> dict | None:
        return {
            "lat": 48.8566,
            "lng": 2.3522,
            "formatted": f"{address}, Paris, France",
            "country": "France",
            "city": "Paris",
        }

    async def reverse_geocode(self, lat: float, lng: float) -> dict | None:
        return {
            "formatted": f"{lat:.4f}, {lng:.4f} - Mock Address",
            "country": "France",
            "city": "Paris",
        }
