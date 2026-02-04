import React, { useState } from 'react';
import PlayerAuction from './components/PlayerAuction';
import CategorySelector from './components/CategorySelector';
import TeamStats from './components/TeamStats';
import Leaderboard from './components/Leaderboard';
import './App.css';

const CATEGORIES = [
  'Marquee Players',
  'Indian Batsmen',
  'Foreign Batsmen',
  'Indian Bowlers',
  'Foreign Bowlers',
  'Indian All-rounders',
  'Foreign All-rounders',
  'Indian Wicket Keepers',
  'Foreign Wicket Keepers'
];

const INITIAL_TEAMS = [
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

function App() {
  const [currentCategory, setCurrentCategory] = useState(CATEGORIES[0]);
  const [showStats, setShowStats] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [auctionComplete, setAuctionComplete] = useState(false);
  const [teams, setTeams] = useState(INITIAL_TEAMS);

  const handleCategoryComplete = () => {
    const nextIndex = CATEGORIES.indexOf(currentCategory) + 1;
    if (nextIndex < CATEGORIES.length) {
      setCurrentCategory(CATEGORIES[nextIndex]);
    } else {
      setAuctionComplete(true);
    }
  };

  if (auctionComplete) {
    return (
      <div className="app auction-complete-view">
        <header className="app-header complete-header">
          <h1 className="font-display">Auction Complete</h1>
          <p className="subtitle">Final standings and squad summary</p>
        </header>
        <div className="complete-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowLeaderboard(!showLeaderboard)}
          >
            <span className="btn-icon" aria-hidden>🏆</span>
            {showLeaderboard ? 'Team summary' : 'Leaderboard'}
          </button>
        </div>
        {showLeaderboard ? (
          <Leaderboard teams={teams} isFinal />
        ) : (
          <TeamStats teams={teams} isFullScreen />
        )}
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="font-display">IPL Auction</h1>
        <p className="subtitle">Player auction simulator</p>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setShowStats(!showStats)}
          >
            <span className="btn-icon" aria-hidden>💰</span>
            {showStats ? 'Hide purse' : 'Purse overview'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setShowLeaderboard(!showLeaderboard)}
          >
            <span className="btn-icon" aria-hidden>🏆</span>
            {showLeaderboard ? 'Back to auction' : 'Standings'}
          </button>
        </div>
      </header>

      {showStats && (
        <section className="stats-panel">
          <TeamStats teams={teams} />
        </section>
      )}

      {/* Standings: keep mounted so toggle doesn't lose auction progress */}
      <section
        className={`leaderboard-panel ${showLeaderboard ? '' : 'hidden'}`}
        aria-hidden={!showLeaderboard}
      >
        <Leaderboard teams={teams} isFinal={false} />
      </section>

      {/* Auction: always mounted so position/category aren't reset when returning from Standings */}
      <div className={showLeaderboard ? 'hidden' : ''} aria-hidden={showLeaderboard}>
        <CategorySelector
          categories={CATEGORIES}
          currentCategory={currentCategory}
          onCategorySelect={setCurrentCategory}
        />
        <main className="main-content">
          <PlayerAuction
            teams={teams}
            setTeams={setTeams}
            currentCategory={currentCategory}
            onCategoryComplete={handleCategoryComplete}
          />
        </main>
      </div>
    </div>
  );
}

export default App;
