import asyncio
from tmdb_client import process_movies
import json

async def test():
    print("Inizializzazione test backend...")
    movies = [
        {"Title": "The Matrix", "Year": 1999},
        {"Title": "La vita è bella", "Year": 1997},
        {"Title": "Inception", "Year": 2010}
    ]
    
    print(f"Cerco i provider per {len(movies)} film...")
    results = await process_movies(movies)
    
    print("\nRisultati:")
    print(json.dumps(results, indent=2, ensure_ascii=False))

if __name__ == "__main__":
    print("Ricorda: Devi aver configurato .env con TMDB_API_KEY per far funzionare questo test!")
    asyncio.run(test())
