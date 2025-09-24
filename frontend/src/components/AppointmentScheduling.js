import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../App';
import IntakeForms from './IntakeForms';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AppointmentScheduling = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [availability, setAvailability] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [sessionType, setSessionType] = useState('');
  const [isAdolescent, setIsAdolescent] = useState(false);
  const [description, setDescription] = useState('');
  const [urgencyLevel, setUrgencyLevel] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentStep, setCurrentStep] = useState(1); // 1: Form Selection, 2: Intake Form, 3: Appointment Scheduling
  const [intakeFormId, setIntakeFormId] = useState(null);
  const [existingIntakeForms, setExistingIntakeForms] = useState({ adult_forms: [], adolescent_forms: [] });
  const { user } = useAuth();

  // Session type options with categories
  const sessionTypes = {
    'Relationship & Family Issues': [
      { value: 'relationship_family_marriage_counseling', label: 'Marriage or couples counseling' },
      { value: 'relationship_family_family_conflict', label: 'Family conflict' },
      { value: 'relationship_family_parenting_support', label: 'Parenting support' },
      { value: 'relationship_family_divorce_separation', label: 'Divorce or separation' }
    ],
    'Individual Counseling': [
      { value: 'individual_stress_management', label: 'Stress management' },
      { value: 'individual_grief_loss', label: 'Grief and loss' },
      { value: 'individual_life_transitions', label: 'Life transitions (e.g., retirement, relocation)' },
      { value: 'individual_self_esteem_identity', label: 'Self-esteem and identity issues' }
    ],
    'Youth & Adolescent Therapy': [
      { value: 'youth_school_stress', label: 'School stress' },
      { value: 'youth_bullying', label: 'Bullying' },
      { value: 'youth_behavioral_challenges', label: 'Behavioral challenges' },
      { value: 'youth_emotional_regulation', label: 'Emotional regulation' }
    ],
    'Work-Related Concerns': [
      { value: 'work_burnout', label: 'Burnout' },
      { value: 'work_career_coaching', label: 'Career coaching' },
      { value: 'work_workplace_conflict', label: 'Workplace conflict' },
      { value: 'work_life_balance', label: 'Work-life balance' }
    ]
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      fetchAvailability(selectedDate);
    }
  }, [selectedDate]);

  const fetchAppointments = async () => {
    try {
      const response = await axios.get(`${API}/appointments`);
      setAppointments(response.data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  const fetchAvailability = async (date) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/availability/${date}`);
      setAvailability(response.data);
    } catch (error) {
      console.error('Error fetching availability:', error);
      setError('Failed to load availability. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime || !sessionType) {
      setError('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const appointmentData = {
        session_type: sessionType,
        requested_date: selectedDate,
        requested_time: selectedTime,
        is_adolescent: isAdolescent,
        description: description,
        urgency_level: urgencyLevel,
        preferred_location: 'Chaplain Office'
      };

      await axios.post(`${API}/appointments`, appointmentData);
      
      setSuccess('Appointment request submitted successfully! The chaplain will review and respond soon.');
      
      // Reset form
      setSelectedDate('');
      setSelectedTime('');
      setSessionType('');
      setIsAdolescent(false);
      setDescription('');
      setUrgencyLevel(1);
      setAvailability(null);
      
      // Refresh appointments
      fetchAppointments();
      
    } catch (error) {
      console.error('Error submitting appointment:', error);
      setError(error.response?.data?.detail || 'Failed to submit appointment request');
    } finally {
      setSubmitting(false);
    }
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 60); // 60 days from now
    return maxDate.toISOString().split('T')[0];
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

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Appointment Request Form */}
        <div className="dashboard-card">
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Request Appointment</h2>
          
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Session Type Selection */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-3">
                Session Type *
              </label>
              {Object.entries(sessionTypes).map(([category, types]) => (
                <div key={category} className="mb-4">
                  <h4 className="text-sm font-medium text-slate-600 mb-2">{category}</h4>
                  <div className="grid grid-cols-1 gap-2">
                    {types.map(type => (
                      <label key={type.value} className="flex items-center">
                        <input
                          type="radio"
                          name="sessionType"
                          value={type.value}
                          checked={sessionType === type.value}
                          onChange={(e) => setSessionType(e.target.value)}
                          className="mr-3"
                          data-testid={`session-type-${type.value}`}
                        />
                        <span className="text-sm text-slate-700">{type.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Date Selection */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Preferred Date *
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={getMinDate()}
                max={getMaxDate()}
                className="form-input w-full"
                required
                data-testid="appointment-date"
              />
              <p className="text-xs text-slate-500 mt-1">
                Appointments can be scheduled 1-60 days in advance
              </p>
            </div>

            {/* Time Selection */}
            {availability && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3">
                  Available Times *
                </label>
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="loading-spinner"></div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {availability.available_slots.map((slot) => (
                      <button
                        key={slot.time}
                        type="button"
                        onClick={() => setSelectedTime(slot.time)}
                        disabled={!slot.available}
                        className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                          !slot.available
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : selectedTime === slot.time
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                        data-testid={`time-slot-${slot.time}`}
                      >
                        {slot.time}
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-xs text-slate-500 mt-2">
                  {isAdolescent ? '30-minute sessions' : '60-minute sessions'} • 
                  Green = Available, Gray = Unavailable
                </p>
              </div>
            )}

            {/* Client Age Category */}
            <div>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={isAdolescent}
                  onChange={(e) => setIsAdolescent(e.target.checked)}
                  className="mr-3"
                  data-testid="adolescent-checkbox"
                />
                <span className="text-sm font-semibold text-slate-700">
                  This appointment is for an adolescent (30-minute session)
                </span>
              </label>
              <p className="text-xs text-slate-500 mt-1">
                Adult sessions are 60 minutes, adolescent sessions are 30 minutes
              </p>
            </div>

            {/* Urgency Level */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Urgency Level
              </label>
              <select
                value={urgencyLevel}
                onChange={(e) => setUrgencyLevel(parseInt(e.target.value))}
                className="form-input w-full"
                data-testid="urgency-select"
              >
                <option value={1}>1 - Not urgent</option>
                <option value={2}>2 - Low urgency</option>
                <option value={3}>3 - Moderate urgency</option>
                <option value={4}>4 - High urgency</option>
                <option value={5}>5 - Very urgent</option>
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Additional Information
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="form-input w-full"
                rows="3"
                placeholder="Please share any additional context or special requests..."
                data-testid="appointment-description"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting || !selectedDate || !selectedTime || !sessionType}
              className="btn-primary w-full flex items-center justify-center"
              data-testid="submit-appointment"
            >
              {submitting ? (
                <div className="loading-spinner mr-2"></div>
              ) : null}
              {submitting ? 'Submitting Request...' : 'Request Appointment'}
            </button>
          </form>
        </div>

        {/* My Appointments */}
        <div className="dashboard-card">
          <h2 className="text-2xl font-bold text-slate-800 mb-6">My Appointments</h2>
          
          {appointments.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-slate-800 mb-2">No Appointments Yet</h3>
              <p className="text-slate-600">
                Your appointment requests will appear here once submitted.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {appointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="border border-slate-200 rounded-lg p-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-medium text-slate-800">
                        {sessionTypes[Object.keys(sessionTypes).find(category => 
                          sessionTypes[category].some(type => type.value === appointment.session_type)
                        )]?.find(type => type.value === appointment.session_type)?.label || appointment.session_type}
                      </h4>
                      <p className="text-sm text-slate-600">
                        {formatAppointmentDate(appointment.requested_time_start)}
                      </p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeClass(appointment.status)}`}>
                      {appointment.status}
                    </span>
                  </div>

                  {appointment.description && (
                    <p className="text-sm text-slate-600 mb-2">
                      {appointment.description}
                    </p>
                  )}

                  <div className="flex items-center text-xs text-slate-500 space-x-4">
                    <span>
                      Duration: {appointment.is_adolescent ? '30' : '60'} minutes
                    </span>
                    <span>
                      Urgency: {appointment.urgency_level}/5
                    </span>
                  </div>

                  {appointment.chaplain_notes && (
                    <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-800">
                        <strong>Chaplain Notes:</strong> {appointment.chaplain_notes}
                      </p>
                    </div>
                  )}

                  {appointment.declined_reason && (
                    <div className="mt-3 p-3 bg-red-50 rounded-lg">
                      <p className="text-sm text-red-800">
                        <strong>Declined Reason:</strong> {appointment.declined_reason}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppointmentScheduling;