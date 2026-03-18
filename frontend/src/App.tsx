import { useState, useMemo } from 'react';
import axios from 'axios';
import { AlertCircle } from 'lucide-react';
import { FileUploader } from './components/FileUploader';
import { MovieCard } from './components/MovieCard';
import { FilterBar } from './components/FilterBar';
import type { Movie } from './types';
import './App.css';

function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [activeFilters, setActiveFilters] = useState<number[] | 'all' | 'available'>('all');

  const handleFileUpload = async (file: File) => {
    setLoading(true);
    setError(null);
    setMovies([]);
    setActiveFilters('all');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post('/api/upload-csv', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data && response.data.movies) {
        setMovies(response.data.movies);
      } else {
        setError('Received unexpected format from server.');
      }
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.detail || 
        'Failed to connect to the server. Make sure the backend is running on port 8000.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Extract unique providers for the FilterBar
  const uniqueProviders = useMemo(() => {
    const providerMap = new Map<number, string>();
    
    movies.forEach(movie => {
      if (movie.providers) {
        movie.providers.forEach(p => {
          if (!providerMap.has(p.provider_id)) {
            providerMap.set(p.provider_id, p.provider_name);
          }
        });
      }
    });

    return Array.from(providerMap.entries()).map(([id, name]) => ({ id, name }));
  }, [movies]);

  // Filter movies based on active selection
  const filteredMovies = useMemo(() => {
    if (activeFilters === 'all') return movies;
    
    if (activeFilters === 'available') {
      return movies.filter(m => m.providers && m.providers.length > 0);
    }

    // Filter by specific provider IDs (OR logic: match any selected)
    if (Array.isArray(activeFilters)) {
      return movies.filter(m => 
        m.providers && m.providers.some(p => activeFilters.includes(p.provider_id))
      );
    }
    
    return movies;
  }, [movies, activeFilters]);

  return (
    <div className="app-container">
      <header className="header">
        <h1>StreamWatch</h1>
        <p>Your Letterboxd watchlist, matched with Italian streaming providers.</p>
      </header>

      {!loading && movies.length === 0 && (
        <FileUploader onFileSelect={handleFileUpload} />
      )}

      {loading && (
        <div className="loading-container">
          <div className="spinner"></div>
          <p className="loading-text">Analyzing your watchlist. This might take a moment...</p>
        </div>
      )}

      {error && !loading && (
        <div className="error-state">
          <AlertCircle className="state-icon" />
          <h3 className="state-title">Something went wrong</h3>
          <p className="state-desc">{error}</p>
          <button 
            className="filter-btn" 
            style={{ marginTop: '1rem' }}
            onClick={() => setError(null)}
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && movies.length > 0 && (
        <>
          <FilterBar 
            providers={uniqueProviders}
            activeFilters={activeFilters}
            onFilterChange={setActiveFilters}
            moviesCount={movies.length}
          />
          
          {filteredMovies.length === 0 ? (
            <div className="empty-state">
              <h3 className="state-title">No movies found</h3>
              <p className="state-desc">Try changing your filter settings to see more results.</p>
            </div>
          ) : (
            <div className="movies-grid">
              {filteredMovies.map((movie, index) => (
                <MovieCard key={`${movie.title}-${index}`} movie={movie} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
