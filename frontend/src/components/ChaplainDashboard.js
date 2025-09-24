import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../App';
import ClientManagement from './ClientManagement';
import AppointmentManagement from './AppointmentManagement';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChaplainDashboard = () => {
  const [stats, setStats] = useState({
    total_clients: 0,
    upcoming_sessions: 0,
    active_prayer_requests: 0,
    pending_appointments: 0
  });
  const [recentSessions, setRecentSessions] = useState([]);
  const [clients, setClients] = useState([]);
  const [prayerRequests, setPrayerRequests] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, sessionsRes, clientsRes, prayersRes] = await Promise.all([
        axios.get(`${API}/dashboard/stats`),
        axios.get(`${API}/sessions`),
        axios.get(`${API}/clients`),
        axios.get(`${API}/prayer-requests`)
      ]);

      setStats(statsRes.data);
      setRecentSessions(sessionsRes.data.slice(0, 5));
      setClients(clientsRes.data);
      setPrayerRequests(prayersRes.data.slice(0, 5));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation Header */}
      <nav className="nav-header px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-white">Chaplain EMR</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="text-slate-300">Welcome, {user?.first_name}</span>
            <button
              onClick={logout}
              className="text-slate-300 hover:text-white transition-colors"
              data-testid="logout-button"
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-slate-200 px-6">
        <div className="max-w-7xl mx-auto">
          <nav className="flex space-x-8">
            {[
              { key: 'overview', label: 'Overview', icon: '📊' },
              { key: 'appointments', label: 'Appointments', icon: '📅' },
              { key: 'clients', label: 'Clients', icon: '👥' },
              { key: 'sessions', label: 'Sessions', icon: '📝' },
              { key: 'prayers', label: 'Prayer Requests', icon: '🙏' }
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.key
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
                data-testid={`${tab.key}-tab`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'overview' && (
          <div className="fade-in">
            <h2 className="text-2xl font-bold text-slate-800 mb-8" data-testid="dashboard-title">
              Dashboard Overview
            </h2>
            
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="stat-card" data-testid="total-clients-stat">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Total Clients</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.total_clients}</p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-full">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="stat-card" data-testid="pending-appointments-stat">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Pending Appointments</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.pending_appointments}</p>
                  </div>
                  <div className="p-3 bg-yellow-100 rounded-full">
                    <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="stat-card" data-testid="upcoming-sessions-stat">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Upcoming Sessions</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.upcoming_sessions}</p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-full">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="stat-card" data-testid="prayer-requests-stat">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Active Prayers</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.active_prayer_requests}</p>
                  </div>
                  <div className="p-3 bg-purple-100 rounded-full">
                    <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="dashboard-card">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Recent Sessions</h3>
                <div className="space-y-4">
                  {recentSessions.length > 0 ? recentSessions.map(session => (
                    <div key={session.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div>
                        <p className="font-medium text-slate-800">{session.session_type}</p>
                        <p className="text-sm text-slate-600">{formatDate(session.session_date)}</p>
                      </div>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        session.status === 'completed' ? 'bg-green-100 text-green-800' :
                        session.status === 'scheduled' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {session.status}
                      </span>
                    </div>
                  )) : (
                    <p className="text-slate-500 text-center py-8">No recent sessions</p>
                  )}
                </div>
              </div>

              <div className="dashboard-card">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Recent Prayer Requests</h3>
                <div className="space-y-4">
                  {prayerRequests.length > 0 ? prayerRequests.map(prayer => (
                    <div key={prayer.id} className="p-3 bg-slate-50 rounded-lg">
                      <p className="text-sm text-slate-800 mb-2">{prayer.request_text.substring(0, 100)}...</p>
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          prayer.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                          prayer.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {prayer.priority}
                        </span>
                        <span className="text-xs text-slate-500">{formatDate(prayer.created_at)}</span>
                      </div>
                    </div>
                  )) : (
                    <p className="text-slate-500 text-center py-8">No recent prayer requests</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'appointments' && (
          <div className="fade-in">
            <AppointmentManagement />
          </div>
        )}

        {activeTab === 'clients' && (
          <div className="fade-in">
            <ClientManagement />
          </div>
        )}

        {activeTab === 'sessions' && (
          <div className="fade-in">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">Session Management</h2>
            <div className="dashboard-card">
              <p className="text-slate-600">Session scheduling and management features coming soon...</p>
            </div>
          </div>
        )}

        {activeTab === 'prayers' && (
          <div className="fade-in">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">Prayer Requests</h2>
            <div className="dashboard-card">
              <p className="text-slate-600">Prayer request management features coming soon...</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ChaplainDashboard;