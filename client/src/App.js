import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import { AuthProvider } from './context/AuthContext';
import NavigationBar from './components/NavigationBar';

import HomePage from './components/HomePage';
import TopicPage from './components/TopicPage';
import AdminPage from './components/AdminPage';
import ProfilePage from './components/ProfilePage';
import RegistrationPage from './components/RegistrationPage';
import LoginPage from './components/LoginPage';
import ChooseUsernamePage from './components/ChooseUsernamePage';

function App() {
  return (
    <AuthProvider>
      <Router>
        <NavigationBar />
        <Routes>
          <Route path="/" exact element={<HomePage />} />
          <Route path="/topic/:scope/:id" element={<TopicPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/register" element={<RegistrationPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/choose-username" element={<ChooseUsernamePage />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
