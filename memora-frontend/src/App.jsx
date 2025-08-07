import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import SignUp from './pages/SignUp'
import Dashboard from './pages/Dashboard'
import Topics from './pages/Topics';
import DocTags from './pages/DocTags';
import Journal from './pages/Journal';
import MemScoreEvaluation from './pages/MemScoreEvaluation';
import FocusMode from './pages/FocusMode';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/evaluation" element={<MemScoreEvaluation />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/topics" element={<Topics />} />
            <Route path="/doctags" element={<DocTags />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/focus" element={<FocusMode />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
