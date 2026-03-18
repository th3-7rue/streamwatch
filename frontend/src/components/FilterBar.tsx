import React from 'react';
import { Filter } from 'lucide-react';
import './components.css';

interface FilterBarProps {
  providers: { id: number; name: string }[];
  activeFilters: number[] | 'all' | 'available';
  onFilterChange: (filters: number[] | 'all' | 'available') => void;
  moviesCount: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({ 
  providers, 
  activeFilters, 
  onFilterChange,
  moviesCount
}) => {
  const handleProviderClick = (providerId: number) => {
    if (activeFilters === 'all' || activeFilters === 'available') {
      onFilterChange([providerId]);
    } else {
      const newFilters = activeFilters.includes(providerId)
        ? activeFilters.filter(id => id !== providerId)
        : [...activeFilters, providerId];
        
      if (newFilters.length === 0) {
        onFilterChange('all');
      } else {
        onFilterChange(newFilters);
      }
    }
  };

  if (moviesCount === 0) return null;

  return (
    <div className="filter-bar">
      <div className="filter-label">
        <Filter className="filter-icon" />
        <span>Filter options:</span>
      </div>
      
      <div className="filter-options">
        <button 
          className={`filter-btn ${activeFilters === 'all' ? 'active' : ''}`}
          onClick={() => onFilterChange('all')}
        >
          All Movies
        </button>
        
        <button 
          className={`filter-btn ${activeFilters === 'available' ? 'active' : ''}`}
          onClick={() => onFilterChange('available')}
        >
          Streaming Available
        </button>
        
        {providers.map(provider => (
          <button 
            key={provider.id}
            className={`filter-btn ${Array.isArray(activeFilters) && activeFilters.includes(provider.id) ? 'active' : ''}`}
            onClick={() => handleProviderClick(provider.id)}
          >
            {provider.name}
          </button>
        ))}
      </div>
    </div>
  );
};
