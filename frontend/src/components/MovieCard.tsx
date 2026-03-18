import React from 'react';
import type { Movie } from '../types';
import { ImageOff } from 'lucide-react';
import './components.css';

interface MovieCardProps {
  movie: Movie;
}

export const MovieCard: React.FC<MovieCardProps> = ({ movie }) => {
  const posterUrl = movie.poster_path 
    ? `https://image.tmdb.org/t/p/w200${movie.poster_path}`
    : null;

  return (
    <div className="glass-panel movie-card">
      <div className="card-content">
        <div className="poster-container">
          {posterUrl ? (
            <img src={posterUrl} alt={`${movie.title} poster`} className="movie-poster" loading="lazy" />
          ) : (
            <div className="poster-placeholder">
              <ImageOff size={32} />
            </div>
          )}
        </div>
        
        <div className="movie-info">
          <h3 className="movie-title">{movie.title}</h3>
          {movie.year && <div className="movie-year">{movie.year}</div>}
          
          <div className="providers-container">
            <h4 className="providers-title">Streaming on</h4>
            
            {movie.providers && movie.providers.length > 0 ? (
              <div className="providers-list">
                {movie.providers.map(provider => (
                  <img 
                    key={provider.provider_id}
                    src={`https://image.tmdb.org/t/p/original${provider.logo_path}`}
                    alt={provider.provider_name}
                    title={provider.provider_name}
                    className="provider-logo"
                  />
                ))}
              </div>
            ) : (
              <div className="no-providers">Not available in streaming (IT)</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
