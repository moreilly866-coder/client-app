import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../App';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AppointmentManagement = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingIds, setProcessingIds] = useState(new Set());
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const response = await axios.get(`${API}/appointments`);
      setAppointments(response.data.sort((a, b) => 
        new Date(a.requested_time_start) - new Date(b.requested_time_start)
      ));
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setError('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const updateAppointmentStatus = async (appointmentId, status, notes = '', declinedReason = '') => {
    setProcessingIds(prev => new Set(prev).add(appointmentId));
    setError('');

    try {
      const updateData = {
        status: status,
        chaplain_notes: notes,
        declined_reason: declinedReason
      };

      await axios.put(`${API}/appointments/${appointmentId}`, updateData);
      
      // Refresh appointments
      await fetchAppointments();
      
    } catch (error) {
      console.error('Error updating appointment:', error);
      setError(error.response?.data?.detail || 'Failed to update appointment');
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(appointmentId);
        return newSet;
      });
    }
  };

  const handleApprove = (appointmentId) => {
    const notes = prompt('Add any notes for this appointment (optional):');
    if (notes !== null) { // User didn't cancel
      updateAppointmentStatus(appointmentId, 'approved', notes);
    }
  };

  const handleDecline = (appointmentId) => {
    const reason = prompt('Please provide a reason for declining this appointment:');
    if (reason && reason.trim()) {
      updateAppointmentStatus(appointmentId, 'declined', '', reason);
    } else if (reason !== null) {
      alert('Please provide a reason for declining the appointment.');
    }
  };

  const formatAppointmentDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'declined':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getUrgencyBadgeClass = (level) => {
    if (level >= 4) return 'bg-red-100 text-red-800';
    if (level >= 3) return 'bg-orange-100 text-orange-800';
    return 'bg-blue-100 text-blue-800';
  };

  const getClientName = (appointment) => {
    // In a real app, you'd fetch client details
    return `Client ${appointment.client_id.substring(0, 8)}`;
  };

  const sessionTypeLabels = {
    'relationship_family_marriage_counseling': 'Marriage or couples counseling',
    'relationship_family_family_conflict': 'Family conflict',
    'relationship_family_parenting_support': 'Parenting support',
    'relationship_family_divorce_separation': 'Divorce or separation',
    'individual_stress_management': 'Stress management',
    'individual_grief_loss': 'Grief and loss',
    'individual_life_transitions': 'Life transitions',
    'individual_self_esteem_identity': 'Self-esteem and identity issues',
    'youth_school_stress': 'School stress',
    'youth_bullying': 'Bullying',
    'youth_behavioral_challenges': 'Behavioral challenges',
    'youth_emotional_regulation': 'Emotional regulation',
    'work_burnout': 'Burnout',
    'work_career_coaching': 'Career coaching',
    'work_workplace_conflict': 'Workplace conflict',
    'work_life_balance': 'Work-life balance'
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800">Appointment Requests</h2>
        <div className="text-sm text-slate-600">
          Total Requests: {appointments.length}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {appointments.length === 0 ? (
        <div className="dashboard-card text-center py-12">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-slate-800 mb-2">No Appointment Requests</h3>
          <p className="text-slate-600">
            Client appointment requests will appear here for your review and approval.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {appointments.map((appointment) => (
            <div
              key={appointment.id}
              className="dashboard-card hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-semibold text-slate-800">
                      {sessionTypeLabels[appointment.session_type] || appointment.session_type}
                    </h3>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeClass(appointment.status)}`}>
                      {appointment.status}
                    </span>
                    {appointment.urgency_level >= 3 && (
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getUrgencyBadgeClass(appointment.urgency_level)}`}>
                        Urgency: {appointment.urgency_level}/5
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 mb-1">
                    Client: {getClientName(appointment)}
                  </p>
                  <p className="text-sm text-slate-600">
                    Requested: {formatAppointmentDate(appointment.requested_time_start)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-slate-600">
                    <span className="font-medium mr-2">Duration:</span>
                    <span>{appointment.is_adolescent ? '30' : '60'} minutes</span>
                    {appointment.is_adolescent && (
                      <span className="ml-2 px-2 py-1 text-xs bg-purple-100 text-purple-800 rounded">
                        Adolescent
                      </span>
                    )}
                  </div>
                  <div className="flex items-center text-sm text-slate-600">
                    <span className="font-medium mr-2">Submitted:</span>
                    <span>{new Date(appointment.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center text-sm text-slate-600">
                    <span className="font-medium mr-2">Location:</span>
                    <span>{appointment.preferred_location || 'Chaplain Office'}</span>
                  </div>
                  <div className="flex items-center text-sm text-slate-600">
                    <span className="font-medium mr-2">End Time:</span>
                    <span>{new Date(appointment.requested_time_end).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  </div>
                </div>
              </div>

              {appointment.description && (
                <div className="mb-4 p-3 bg-slate-50 rounded-lg">
                  <h4 className="font-medium text-slate-700 mb-2">Client Notes:</h4>
                  <p className="text-sm text-slate-600">{appointment.description}</p>
                </div>
              )}

              {appointment.chaplain_notes && (
                <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                  <h4 className="font-medium text-blue-700 mb-2">Your Notes:</h4>
                  <p className="text-sm text-blue-800">{appointment.chaplain_notes}</p>
                </div>
              )}

              {appointment.declined_reason && (
                <div className="mb-4 p-3 bg-red-50 rounded-lg">
                  <h4 className="font-medium text-red-700 mb-2">Decline Reason:</h4>
                  <p className="text-sm text-red-800">{appointment.declined_reason}</p>
                </div>
              )}

              {appointment.status === 'requested' && (
                <div className="flex space-x-3">
                  <button
                    onClick={() => handleApprove(appointment.id)}
                    disabled={processingIds.has(appointment.id)}
                    className="btn-primary flex-1 flex items-center justify-center"
                    data-testid={`approve-appointment-${appointment.id}`}
                  >
                    {processingIds.has(appointment.id) ? (
                      <div className="loading-spinner mr-2"></div>
                    ) : (
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                    {processingIds.has(appointment.id) ? 'Processing...' : 'Approve & Schedule'}
                  </button>
                  
                  <button
                    onClick={() => handleDecline(appointment.id)}
                    disabled={processingIds.has(appointment.id)}
                    className="btn-secondary flex-1 flex items-center justify-center"
                    data-testid={`decline-appointment-${appointment.id}`}
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Decline
                  </button>
                </div>
              )}

              {appointment.status === 'approved' && (
                <div className="flex items-center justify-center p-3 bg-green-50 rounded-lg">
                  <svg className="w-5 h-5 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-green-800 font-medium">
                    Approved - Synced to your calendar
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Pending</p>
              <p className="text-2xl font-bold text-slate-900">
                {appointments.filter(a => a.status === 'requested').length}
              </p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">Approved</p>
              <p className="text-2xl font-bold text-slate-900">
                {appointments.filter(a => a.status === 'approved').length}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">High Urgency</p>
              <p className="text-2xl font-bold text-slate-900">
                {appointments.filter(a => a.urgency_level >= 4).length}
              </p>
            </div>
            <div className="p-3 bg-red-100 rounded-full">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-600">This Week</p>
              <p className="text-2xl font-bold text-slate-900">
                {appointments.filter(a => {
                  const appointmentDate = new Date(a.requested_time_start);
                  const weekStart = new Date();
                  const weekEnd = new Date();
                  weekEnd.setDate(weekEnd.getDate() + 7);
                  return appointmentDate >= weekStart && appointmentDate <= weekEnd;
                }).length}
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppointmentManagement;