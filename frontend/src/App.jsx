import React, { useState } from 'react';
import Header from './components/Header.jsx';
import TriageBoard from './components/TriageBoard.jsx';
import { useTriageData } from './hooks/useTriageData.js';

function App() {
  const [filters, setFilters] = useState({
    priority: '',
    environment: '',
  });

  const { bugs, stats, isLoading, error, updateBug } = useTriageData(filters);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  if (error) {
    return (
      <div className="app">
        <Header stats={null} filters={filters} onFilterChange={handleFilterChange} />
        <div className="error-container">
          <h2>Error Loading Data</h2>
          <p>{error.message}</p>
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <Header
        stats={stats}
        filters={filters}
        onFilterChange={handleFilterChange}
      />
      <main className="main-content">
        <TriageBoard
          bugs={bugs}
          isLoading={isLoading}
          onUpdateBug={updateBug}
        />
      </main>
    </div>
  );
}

export default App;
