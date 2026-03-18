import httpx
import asyncio
from pydantic_settings import BaseSettings
from typing import List, Dict, Any
import sqlite3
import json
import time
import os

CACHE_DB = "tmdb_cache.db"
CACHE_TTL = 86400  # 1 giorno in secondi

def init_db():
    conn = sqlite3.connect(CACHE_DB)
    conn.execute('''
        CREATE TABLE IF NOT EXISTS movies_cache (
            movie_key TEXT PRIMARY KEY,
            data TEXT,
            timestamp REAL
        )
    ''')
    conn.commit()
    conn.close()

init_db()

def get_cached_movie(movie_key: str):
    try:
        conn = sqlite3.connect(CACHE_DB, timeout=10.0)
        cursor = conn.cursor()
        cursor.execute("SELECT data, timestamp FROM movies_cache WHERE movie_key = ?", (movie_key,))
        row = cursor.fetchone()
        conn.close()
        
        if row:
            data_json, timestamp = row
            if time.time() - timestamp < CACHE_TTL:
                return json.loads(data_json)
    except Exception as e:
        print(f"Errore lettura cache per {movie_key}: {e}")
    return None

def set_cached_movie(movie_key: str, data: dict):
    try:
        conn = sqlite3.connect(CACHE_DB, timeout=10.0)
        conn.execute("INSERT OR REPLACE INTO movies_cache (movie_key, data, timestamp) VALUES (?, ?, ?)",
                     (movie_key, json.dumps(data), time.time()))
        conn.commit()
        conn.close()
    except Exception as e:
         print(f"Errore scrittura cache per {movie_key}: {e}")


class Settings(BaseSettings):
    tmdb_api_key: str = ""
    
    class Config:
        env_file = ".env"

settings = Settings()

TMDB_BASE_URL = "https://api.themoviedb.org/3"
HEADERS = {
    "accept": "application/json"
}

async def fetch_movie_providers(client: httpx.AsyncClient, movie: Dict[str, Any]) -> Dict[str, Any]:
    title = movie.get('Title')
    year = movie.get('Year')
    
    result = {
        "title": title,
        "year": year,
        "poster_path": None,
        "providers": []
    }
    
    # Chiave per la cache
    movie_key = f"{title}_{year}"
    
    # 0. Controlliamo se esiste nella cache valida
    cached_data = get_cached_movie(movie_key)
    if cached_data:
        return cached_data
    
    # 1. Ricerca del film
    search_url = f"{TMDB_BASE_URL}/search/movie"
    # Convertiamo l'anno in int se possibile, altrimenti cerchiamo senza anno
    year_int = None
    try:
        year_int = int(year) if year else None
    except ValueError:
        pass
        
    params = {"query": title, "year": year_int, "api_key": settings.tmdb_api_key}
    
    try:
        response = await client.get(search_url, params=params)
        response.raise_for_status()
        data = response.json()
        
        if not data.get('results'):
            set_cached_movie(movie_key, result)
            return result
            
        first_match = data['results'][0]
        movie_id = first_match['id']
        result['poster_path'] = first_match.get('poster_path')
        
        # 2. Ricerca provider streaming
        providers_url = f"{TMDB_BASE_URL}/movie/{movie_id}/watch/providers"
        prov_response = await client.get(providers_url, params={"api_key": settings.tmdb_api_key})
        prov_response.raise_for_status()
        prov_data = prov_response.json()
        
        # 3. Filtro per l'Italia (IT)
        it_providers = prov_data.get('results', {}).get('IT', {})
        if not it_providers:
            set_cached_movie(movie_key, result)
            return result
            
        flatrates = it_providers.get('flatrate', [])
        free = it_providers.get('free', [])
        ads = it_providers.get('ads', [])
        
        seen = set()
        all_providers = []
        for p in flatrates + free + ads:
            if p['provider_id'] not in seen:
                seen.add(p['provider_id'])
                all_providers.append({
                    "provider_id": p['provider_id'],
                    "provider_name": p['provider_name'],
                    "logo_path": p.get('logo_path')
                })
                
        result['providers'] = all_providers
        set_cached_movie(movie_key, result)
        return result
        
    except Exception as e:
        print(f"Errore durante l'elaborazione di '{title}': {str(e)}")
        return result

async def process_movies(movies: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    # Limita le connessioni e mantienile per evitare Timeouts/RateLimits severi
    limits = httpx.Limits(max_keepalive_connections=8, max_connections=12)
    # Impostiamo il timeout a 10s
    timeout = httpx.Timeout(10.0)
    
    async with httpx.AsyncClient(headers=HEADERS, limits=limits, timeout=timeout) as client:
        # Usiamo un semaforo per smaltire non più di 5 film alla volta
        semaphore = asyncio.Semaphore(5)
        
        async def sem_fetch(movie):
            async with semaphore:
                return await fetch_movie_providers(client, movie)
                
        tasks = [sem_fetch(movie) for movie in movies]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        # Filtriamo le eventuali eccezioni ritornate dal gather
        valid_results = []
        for i, res in enumerate(results):
            if isinstance(res, Exception):
                print(f"Errore non gestito per '{movies[i]['Title']}': {str(res)}")
                valid_results.append({
                    "title": movies[i]['Title'],
                    "year": movies[i]['Year'],
                    "poster_path": None,
                    "providers": []
                })
            else:
                valid_results.append(res)
                
        return valid_results
