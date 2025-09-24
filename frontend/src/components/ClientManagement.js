import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ClientProfile from './ClientProfile';
import { useAuth } from '../App';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ClientManagement = () => {
  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [view, setView] = useState('list'); // 'list' or 'profile'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [clientsRes, usersRes] = await Promise.all([
        axios.get(`${API}/client-profiles`),
        axios.get(`${API}/users`) // We need to add this endpoint
      ]);

      setClients(clientsRes.data);
      // Filter users to show only clients
      const clientUsers = usersRes.data?.filter(u => u.role === 'client') || [];
      setUsers(clientUsers);
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Failed to load client data');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not provided';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getClientUser = (userId) => {
    return users.find(u => u.id === userId);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (view === 'profile' && selectedClient) {
    return (
      <div>
        <button
          onClick={() => {
            setView('list');
            setSelectedClient(null);
          }}
          className="btn-secondary mb-6"
          data-testid="back-to-list-btn"
        >
          ← Back to Client List
        </button>
        <ClientProfile 
          clientUserId={selectedClient.user_id} 
          isChaplainView={true}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800">Client Management</h2>
        <div className="text-sm text-slate-600">
          Total Clients: {clients.length}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {clients.length === 0 ? (
        <div className="dashboard-card text-center py-12">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-slate-800 mb-2">No Client Profiles Yet</h3>
          <p className="text-slate-600 mb-6">
            Client profiles will appear here when clients register and complete their intake forms.
          </p>
          <p className="text-sm text-slate-500">
            Clients can register at the same login page by selecting "Client/Parishioner" role.
          </p>
        </div>
      ) : (
        <div className="dashboard-card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Client Name</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Contact</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Date of Birth</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Denomination</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Last Updated</th>
                  <th className="text-left py-3 px-4 font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.map(client => {
                  const clientUser = getClientUser(client.user_id);
                  return (
                    <tr key={client.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-4 px-4">
                        <div>
                          <div className="font-medium text-slate-800">
                            {clientUser ? `${clientUser.first_name} ${clientUser.last_name}` : 'Unknown Client'}
                          </div>
                          <div className="text-sm text-slate-600">{clientUser?.email}</div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-sm">
                          <div>{client.phone || 'No phone'}</div>
                          <div className="text-slate-600">{client.address ? client.address.substring(0, 30) + '...' : 'No address'}</div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-sm">
                        {formatDate(client.date_of_birth)}
                      </td>
                      <td className="py-4 px-4 text-sm">
                        {client.denomination || 'Not specified'}
                      </td>
                      <td className="py-4 px-4 text-sm text-slate-600">
                        {formatDate(client.updated_at)}
                      </td>
                      <td className="py-4 px-4">
                        <button
                          onClick={() => {
                            setSelectedClient(client);
                            setView('profile');
                          }}
                          className="btn-primary text-sm"
                          data-testid={`view-profile-${client.id}`}
                        >
                          View Profile
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Active Clients</p>
              <p className="text-2xl font-bold text-slate-900">{clients.length}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">With Medical Info</p>
              <p className="text-2xl font-bold text-slate-900">
                {clients.filter(c => c.medications?.length > 0 || c.medical_conditions?.length > 0).length}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Previous Treatment</p>
              <p className="text-2xl font-bold text-slate-900">
                {clients.filter(c => c.previous_treatments?.length > 0).length}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientManagement;