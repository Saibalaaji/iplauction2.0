import React, { useState, useEffect, useRef } from 'react';
import Papa from 'papaparse';
import './PlayerAuction.css';
import Leaderboard from './Leaderboard';

const DEFAULT_TEAMS = [
  { name: 'Chennai Super Kings', purse: 1000000000, players: [] },
  { name: 'Delhi Capitals', purse: 1000000000, players: [] },
  { name: 'Gujarat Titans', purse: 1000000000, players: [] },
  { name: 'Kolkata Knight Riders', purse: 1000000000, players: [] },
  { name: 'Lucknow Super Giants', purse: 1000000000, players: [] },
  { name: 'Mumbai Indians', purse: 1000000000, players: [] },
  { name: 'Punjab Kings', purse: 1000000000, players: [] },
  { name: 'Rajasthan Royals', purse: 1000000000, players: [] },
  { name: 'Royal Challengers Bangalore', purse: 1000000000, players: [] },
  { name: 'Sunrisers Hyderabad', purse: 1000000000, players: [] }
];

const PlayerAuction = ({
  teams: propsTeams,
  setTeams: propsSetTeams,
  currentCategory: propsCurrentCategory,
  onCategoryComplete
}) => {
  const [players, setPlayers] = useState([]);
  const [filteredPlayers, setFilteredPlayers] = useState([]);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [currentBid, setCurrentBid] = useState(0);
  const [selectedTeam, setSelectedTeam] = useState('');
  const [loading, setLoading] = useState(true);
  const [timer, setTimer] = useState(30);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [currentCategory, setCurrentCategory] = useState('');
  const [isAuctionComplete, setIsAuctionComplete] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [manuallySelectedPlayer, setManuallySelectedPlayer] = useState(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [internalTeams, setInternalTeams] = useState(DEFAULT_TEAMS);
  const [isProcessingSale, setIsProcessingSale] = useState(false);
  const categoryCompleteCalled = useRef(false);
  const saleInProgressRef = useRef(false);

  const teams = propsTeams != null ? propsTeams : internalTeams;
  const setTeams = propsSetTeams != null ? propsSetTeams : setInternalTeams;
  const isControlled = Boolean(propsCurrentCategory != null && onCategoryComplete);

  const categoryFiles = [
    { name: 'Marquee Players', file: 'marquee-players.csv' },
    { name: 'Indian Batsmen', file: 'indian-batsmen.csv' },
    { name: 'Foreign Batsmen', file: 'foreign-batsmen.csv' },
    { name: 'Indian Bowlers', file: 'indian-bowlers.csv' },
    { name: 'Foreign Bowlers', file: 'foreign-bowlers.csv' },
    { name: 'Indian All-rounders', file: 'indian-all-rounders.csv' },
    { name: 'Foreign All-rounders', file: 'foreign-all-rounders.csv' },
    { name: 'Indian Wicket Keepers', file: 'indian-wicket-keepers.csv' },
    { name: 'Foreign Wicket Keepers', file: 'foreign-wicket-keepers.csv' }
  ];

  useEffect(() => {
    const loadPlayers = async () => {
      try {
        const allPlayers = [];
        let playerIdCounter = 1;

        for (const category of categoryFiles) {
          const response = await fetch(`/players/${category.file}`);
          if (!response.ok) {
            console.warn(`Could not load ${category.file}`);
            continue;
          }
          
          const csvText = await response.text();
          
          const results = await new Promise((resolve, reject) => {
            Papa.parse(csvText, {
              header: true,
              skipEmptyLines: true,
              complete: resolve,
              error: reject
            });
          });

          const categoryPlayers = results.data.map((player) => ({
            id: playerIdCounter++,
            name: player.Name,
            role: player.Role,
            nationality: player.Set || category.name,
            category: category.name,
            basePrice: parseInt(player.BasePrice),
            points: parseInt(player.Points),
            stats: {
              matches: parseInt(player.Matches) || 0,
              runs: parseInt(player.Runs) || 0,
              average: parseFloat(player.Average) || 0,
              strikeRate: parseFloat(player.StrikeRate) || 0
            }
          }));
          allPlayers.push(...categoryPlayers);
        }

        setPlayers(allPlayers);
        if (isControlled && propsCurrentCategory) {
          setCurrentCategory(propsCurrentCategory);
          setFilteredPlayers(allPlayers.filter(p => p.category === propsCurrentCategory));
        } else {
          setCurrentCategory(allPlayers[0]?.category ?? '');
          setFilteredPlayers(allPlayers);
        }
        setCurrentPlayerIndex(0);
        setLoading(false);
      } catch (err) {
        setLoading(false);
      }
    };

    loadPlayers();
  }, []);

  useEffect(() => {
    if (!isControlled || !propsCurrentCategory || players.length === 0) return;
    categoryCompleteCalled.current = false;
    setCurrentCategory(propsCurrentCategory);
    setFilteredPlayers(players.filter(p => p.category === propsCurrentCategory));
    setCurrentPlayerIndex(0);
    setCurrentBid(0);
    setSelectedTeam('');
  }, [propsCurrentCategory, isControlled, players]);

  useEffect(() => {
    if (
      isControlled &&
      onCategoryComplete &&
      filteredPlayers.length > 0 &&
      currentPlayerIndex >= filteredPlayers.length &&
      !categoryCompleteCalled.current
    ) {
      categoryCompleteCalled.current = true;
      onCategoryComplete();
    }
  }, [currentPlayerIndex, filteredPlayers.length, isControlled, onCategoryComplete]);

  useEffect(() => {
    saleInProgressRef.current = false;
    setIsProcessingSale(false);
  }, [currentPlayerIndex]);

  /* Countdown timer: runs when bidding has started, stops at 0 */
  useEffect(() => {
    if (!isTimerRunning) return;
    const id = setInterval(() => {
      setTimer(prev => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isTimerRunning]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      const categoryPlayers = players.filter(p => p.category === currentCategory);
      setFilteredPlayers(categoryPlayers);
      setShowSearchResults(false);
      return;
    }
    const filtered = players.filter(player =>
      player.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      player.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      player.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
    if (filtered.length > 0) {
      setFilteredPlayers(filtered);
      setCurrentPlayerIndex(0);
    } else {
      setFilteredPlayers(players.filter(p => p.category === currentCategory));
    }
    setShowSearchResults(true);
  }, [searchQuery, players, currentCategory]);

  useEffect(() => {
    if (players.length === 0 || isControlled) return;
    if (currentPlayerIndex >= players.length) {
      const lastPlayer = players[players.length - 1];
      if (lastPlayer) {
        setIsAuctionComplete(true);
        setShowLeaderboard(true);
      }
    }
  }, [currentPlayerIndex, players, isControlled]);

  const getBidIncrement = (currentBid) => {
    // Convert to crores for easier comparison
    const bidInCrores = currentBid / 10000000;
    if (bidInCrores < 5) {
      return 2500000;  // 25 lakhs
    } else if (bidInCrores < 10) {
      return 5000000;  // 50 lakhs
    } else {
      return 10000000;  // 1 Cr
    }
  };

  const handleBid = () => {
    if (currentBid === 0) {
      setCurrentBid(players[currentPlayerIndex].basePrice);
    } else {
      const increment = getBidIncrement(currentBid);
      setCurrentBid(prev => prev + increment);
    }
    setIsTimerRunning(true);
    setTimer(30);
  };

  const handleSold = () => {
    if (saleInProgressRef.current || isProcessingSale) return;
    if (!selectedTeam || currentBid <= 0) return;

    saleInProgressRef.current = true;
    setIsProcessingSale(true);

    const currentPlayer = manuallySelectedPlayer || filteredPlayers[currentPlayerIndex];
    const teamToUpdate = selectedTeam;
    const bidAmount = currentBid;

    setTeams(prevTeams => prevTeams.map(team =>
      team.name === teamToUpdate
        ? {
            ...team,
            purse: team.purse - bidAmount,
            players: [...team.players, { ...currentPlayer, soldFor: bidAmount }]
          }
        : team
    ));

    setManuallySelectedPlayer(null);
    setCurrentPlayerIndex(prev => prev + 1);
    setCurrentBid(0);
    setSelectedTeam('');
    setIsTimerRunning(false);
    setTimer(30);
  };

  const handleSkip = () => {
    setCurrentPlayerIndex(prev => prev + 1);
    setCurrentBid(0);
    setSelectedTeam('');
    setIsTimerRunning(false);
    setTimer(30);
  };


  const calculateTimeLeft = () => {
    const radius = 24;
    const circumference = 2 * Math.PI * radius;
    const elapsed = 30 - timer;
    return (elapsed / 30) * circumference;
  };

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
  };

  const handlePlayerSelect = (player) => {
    setManuallySelectedPlayer(player);
    const categoryPlayers = players.filter(p => p.category === currentCategory);
    setFilteredPlayers(categoryPlayers);
    const categoryPlayerIndex = categoryPlayers.findIndex(p => p.id === player.id);
    if (categoryPlayerIndex !== -1) {
      setCurrentPlayerIndex(categoryPlayerIndex);
    }
    setSearchQuery('');
    setShowSearchResults(false);
  };

  const getCategories = () => {
    const categories = {};
    players.forEach(player => {
      if (!categories[player.category]) {
        categories[player.category] = {
          name: player.category,
          players: [],
          totalBasePrice: 0
        };
      }
      categories[player.category].players.push(player);
      categories[player.category].totalBasePrice += player.basePrice;
    });
    return Object.values(categories);
  };

  const getCategoryStats = (category) => {
    const categoryPlayers = players.filter(p => p.category === category);
    const indian = categoryPlayers.filter(p => p.nationality.includes('Indian') || p.category.includes('Indian')).length;
    const foreign = categoryPlayers.filter(p => p.nationality.includes('Foreign') || p.category.includes('Foreign')).length;
    const batsmen = categoryPlayers.filter(p => p.role === 'Batsman' || p.role === 'BATSMAN').length;
    const bowlers = categoryPlayers.filter(p => p.role === 'Bowler' || p.role === 'BOWLER').length;
    const allRounders = categoryPlayers.filter(p => p.role === 'All-rounder' || p.role === 'ALL-ROUNDER').length;
    const wicketKeepers = categoryPlayers.filter(p => p.role === 'Wicket Keeper' || p.role === 'WICKET KEEPER').length;
    
    return { indian, foreign, batsmen, bowlers, allRounders, wicketKeepers };
  };

  const jumpToCategory = (categoryName) => {
    const firstPlayerIndex = players.findIndex(p => p.category === categoryName);
    if (firstPlayerIndex !== -1) {
      setCurrentPlayerIndex(firstPlayerIndex);
      setCurrentCategory(categoryName);
    }
  };

  if (loading) {
    return <div className="loading">Loading players...</div>;
  }

  if (isControlled && filteredPlayers.length > 0 && currentPlayerIndex >= filteredPlayers.length) {
    return <div className="loading">Loading next category...</div>;
  }

  if (!isControlled && isAuctionComplete) {
    return (
      <div className="auction-complete">
        <h2>Auction complete</h2>
        <Leaderboard teams={teams} isFinal />
      </div>
    );
  }

  if (!isControlled && showLeaderboard) {
    return (
      <div className="category-complete">
        <h2>Current standings</h2>
        <Leaderboard teams={teams} isFinal={false} />
        <div className="leaderboard-actions">
          <button type="button" className="continue-button" onClick={() => setShowLeaderboard(false)}>
            Back to auction
          </button>
        </div>
      </div>
    );
  }

  const currentPlayer = manuallySelectedPlayer || filteredPlayers[currentPlayerIndex];

  // Handle search errors gracefully
  if (!currentPlayer && searchQuery.trim() !== '') {
    // Clear search and reset to current category
    const categoryPlayers = players.filter(p => p.category === currentCategory);
    if (categoryPlayers.length > 0) {
      setFilteredPlayers(categoryPlayers);
      setCurrentPlayerIndex(0);
      setSearchQuery('');
      setShowSearchResults(false);
      return null; // Prevent rendering error, just reset state
    }
  }

  if (!currentPlayer && players.length > 0) {
    // Fallback to first player of current category
    const categoryPlayers = players.filter(p => p.category === currentCategory);
    if (categoryPlayers.length > 0) {
      setFilteredPlayers(categoryPlayers);
      setCurrentPlayerIndex(0);
      return null; // Prevent rendering error, just reset state
    }
  }

  if (!currentPlayer) {
    return (
      <div className="error-container">
        <div className="error-message">
          <h2>No player data available</h2>
          <p>There was an issue loading the player data.</p>
          <div className="error-actions">
            <button 
              className="retry-btn"
              onClick={() => window.location.reload()}
            >
              Reload Page
            </button>
            <button 
              className="reset-btn"
              onClick={() => {
                setSearchQuery('');
                setShowSearchResults(false);
                setCurrentPlayerIndex(0);
                if (players.length > 0) {
                  setFilteredPlayers(players);
                }
              }}
            >
              Reset Search
            </button>
          </div>
          <div className="debug-info">
            <p><strong>Debug Info:</strong></p>
            <p>Total Players Loaded: <span>{players.length}</span></p>
            <p>Current Player Index: <span>{currentPlayerIndex}</span></p>
            <p>Loading Status: <span>{loading ? 'Loading...' : 'Complete'}</span></p>
            <p>Current Category: <span>{currentCategory}</span></p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auction-container">
      <div className="main-content">
        <div className="auction-header">
          <h1 className="auction-title">IPL Auction</h1>
          <div className="header-controls">
            <div className="search-container">
              <div className="search-input-wrapper">
                <input 
                  type="text" 
                  placeholder="Search Player" 
                  className="search-input"
                  value={searchQuery}
                  onChange={handleSearch}
                />
                {searchQuery.trim() !== '' && (
                  <button 
                    className="clear-search-btn"
                    onClick={() => {
                      setSearchQuery('');
                      setShowSearchResults(false);
                      setFilteredPlayers(players);
                    }}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>
              {showSearchResults && searchQuery.trim() !== '' && filteredPlayers.length > 0 && (
                <div className="search-results">
                  <div className="search-results-header">
                    <span>{filteredPlayers.length} players found</span>
                    <button 
                      className="close-search-btn"
                      onClick={() => {
                        setSearchQuery('');
                        setShowSearchResults(false);
                        setFilteredPlayers(players);
                      }}
                    >
                      Close
                    </button>
                  </div>
                  {filteredPlayers.map(player => (
                    <div 
                      key={player.id} 
                      className="search-result-item"
                      onClick={() => handlePlayerSelect(player)}
                    >
                      <div className="player-search-name">{player.name}</div>
                      <div className="player-search-details">
                        <span>{player.role}</span>
                        <span>{player.category}</span>
                        <span>₹{(player.basePrice / 10000000).toFixed(2)} Cr</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {showSearchResults && searchQuery.trim() !== '' && filteredPlayers.length === 0 && (
                <div className="search-results no-results">
                  <div className="no-results-message">
                    No players found for "{searchQuery}"
                  </div>
                  <button 
                    className="clear-search-btn-full"
                    onClick={() => {
                      setSearchQuery('');
                      setShowSearchResults(false);
                      setFilteredPlayers(players);
                    }}
                  >
                    Clear Search
                  </button>
                </div>
              )}
            </div>
            {!isControlled && (
              <button
                type="button"
                className="leaderboard-toggle-btn"
                onClick={() => setShowLeaderboard(!showLeaderboard)}
              >
                {showLeaderboard ? 'Back to auction' : 'Standings'}
              </button>
            )}
          </div>
        </div>

        <div className="category-navigation">
          <div className="category-display">
            <div className="category-label">Current Category</div>
            <div className="category-name">
              {currentPlayer?.category || 'Marquee Players'}
            </div>
          </div>
          
          <div className="category-controls">
            <button 
              className="category-nav-btn prev-btn"
              onClick={() => {
                const currentIndex = categoryFiles.findIndex(cat => cat.name === currentPlayer?.category);
                const prevIndex = currentIndex > 0 ? currentIndex - 1 : categoryFiles.length - 1;
                jumpToCategory(categoryFiles[prevIndex].name);
              }}
              title="Previous Category"
            >
              ← Previous
            </button>
            
            <button 
              className="category-nav-btn next-btn"
              onClick={() => {
                const currentIndex = categoryFiles.findIndex(cat => cat.name === currentPlayer?.category);
                const nextIndex = currentIndex < categoryFiles.length - 1 ? currentIndex + 1 : 0;
                jumpToCategory(categoryFiles[nextIndex].name);
              }}
              title="Next Category"
            >
              Next →
            </button>
          </div>
        </div>

        <div className="player-info">
          <div className="player-card">
            <h2 className="player-name">{currentPlayer?.name}</h2>
            <div className="player-essential-details">
              <div className="detail-item">
                <span className="detail-label">Role</span>
                <span className="detail-value">{currentPlayer?.role}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Base Price</span>
                <span className="detail-value">₹{(currentPlayer?.basePrice / 10000000).toFixed(2)} Cr</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Role</span>
                <span className="detail-value">{currentPlayer?.nationality}</span>
              </div>
            </div>
          </div>

          <div className="bidding-section">
            <div className="bidding-header">
              <div className="current-bid">
                <h2>Current Bid</h2>
                <div className={`bid-amount ${isTimerRunning ? 'active' : ''}`}>
                  ₹{(currentBid / 10000000).toFixed(2)} Cr
                </div>
              </div>
              {isTimerRunning && (
                <div className="timer-wrapper">
                  <span className="timer-label">Time left</span>
                  <div className="timer-container">
                    <svg width="52" height="52" viewBox="0 0 52 52">
                      <circle
                        cx="26"
                        cy="26"
                        r="24"
                        className="timer-circle-bg"
                      />
                      <circle
                        cx="26"
                        cy="26"
                        r="24"
                        className="timer-circle"
                        strokeDasharray={2 * Math.PI * 24}
                        strokeDashoffset={calculateTimeLeft()}
                      />
                    </svg>
                    <div className="timer-text">{timer}s</div>
                  </div>
                </div>
              )}
            </div>

            <div className="bid-controls">
              <button 
                className={`bid-button ${isTimerRunning ? 'active' : ''}`}
                onClick={handleBid}
              >
                {currentBid === 0 ? 'Start Bidding' : `+${(getBidIncrement(currentBid) / 10000000).toFixed(2)} Cr`}
              </button>
            </div>

            <div className="team-selection">
              <select 
                value={selectedTeam}
                onChange={(e) => setSelectedTeam(e.target.value)}
                className="team-dropdown"
              >
                <option value="">Select Team</option>
                {teams.map(team => (
                  <option 
                    key={team.name} 
                    value={team.name}
                    disabled={team.purse < currentBid}
                  >
                    {team.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="action-buttons">
              <button 
                className="sold-button"
                onClick={handleSold}
                disabled={!selectedTeam || currentBid === 0 || isProcessingSale}
              >
                {isProcessingSale ? '…' : 'SOLD'}
              </button>
              <button 
                className="skip-button"
                onClick={handleSkip}
              >
                SKIP
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlayerAuction; 