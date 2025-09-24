import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../App';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ClientProfile = ({ clientUserId = null, isChaplainView = false }) => {
  const [profile, setProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    phone: '',
    address: '',
    date_of_birth: '',
    emergency_contacts: [{ name: '', relationship: '', phone: '', email: '' }],
    medications: [{ name: '', dosage: '', frequency: '', prescribing_doctor: '', notes: '' }],
    medical_conditions: [''],
    allergies: [''],
    primary_physician: '',
    previous_treatments: [{ 
      facility_or_provider: '', 
      treatment_type: '', 
      start_date: '', 
      end_date: '', 
      duration_months: '',
      outcome: '', 
      referral_source: '', 
      notes: '' 
    }],
    current_other_counselors: '',
    spiritual_background: '',
    denomination: '',
    spiritual_practices: [''],
    spiritual_concerns: '',
    presenting_concerns: '',
    goals_for_spiritual_care: '',
    how_they_heard_about_service: ''
  });

  useEffect(() => {
    fetchProfile();
  }, [clientUserId]);

  const initializeFormData = (profileData = null) => {
    const defaultFormData = {
      phone: '',
      address: '',
      date_of_birth: '',
      emergency_contacts: [{ name: '', relationship: '', phone: '', email: '' }],
      medications: [{ name: '', dosage: '', frequency: '', prescribing_doctor: '', notes: '' }],
      medical_conditions: [''],
      allergies: [''],
      primary_physician: '',
      previous_treatments: [{ 
        facility_or_provider: '', 
        treatment_type: '', 
        start_date: '', 
        end_date: '', 
        duration_months: '',
        outcome: '', 
        referral_source: '', 
        notes: '' 
      }],
      current_other_counselors: '',
      spiritual_background: '',
      denomination: '',
      spiritual_practices: [''],
      spiritual_concerns: '',
      presenting_concerns: '',
      goals_for_spiritual_care: '',
      how_they_heard_about_service: ''
    };

    if (!profileData) return defaultFormData;

    // Ensure arrays are properly initialized
    return {
      ...profileData,
      emergency_contacts: profileData.emergency_contacts?.length > 0 
        ? profileData.emergency_contacts 
        : [{ name: '', relationship: '', phone: '', email: '' }],
      medications: profileData.medications?.length > 0 
        ? profileData.medications 
        : [{ name: '', dosage: '', frequency: '', prescribing_doctor: '', notes: '' }],
      medical_conditions: profileData.medical_conditions?.length > 0 
        ? profileData.medical_conditions 
        : [''],
      allergies: profileData.allergies?.length > 0 
        ? profileData.allergies 
        : [''],
      previous_treatments: profileData.previous_treatments?.length > 0 
        ? profileData.previous_treatments 
        : [{ 
          facility_or_provider: '', 
          treatment_type: '', 
          start_date: '', 
          end_date: '', 
          duration_months: '',
          outcome: '', 
          referral_source: '', 
          notes: '' 
        }],
      spiritual_practices: profileData.spiritual_practices?.length > 0 
        ? profileData.spiritual_practices 
        : ['']
    };
  };

  const fetchProfile = async () => {
    try {
      let response;
      if (clientUserId && isChaplainView) {
        // Chaplain viewing client's profile
        response = await axios.get(`${API}/client-profiles/by-user/${clientUserId}`);
      } else {
        // Client viewing their own profile or chaplain viewing their clients
        const profiles = await axios.get(`${API}/client-profiles`);
        response = { data: profiles.data[0] || null };
      }

      if (response.data) {
        setProfile(response.data);
        setFormData(initializeFormData(response.data));
      } else {
        setFormData(initializeFormData());
      }
    } catch (error) {
      if (error.response?.status === 404) {
        // No profile exists, start with empty form for creation
        setFormData(initializeFormData());
        setIsEditing(true);
      } else {
        console.error('Error fetching profile:', error);
        setError('Failed to load profile');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      let response;
      if (profile) {
        // Update existing profile
        response = await axios.put(`${API}/client-profiles/${profile.id}`, formData);
      } else {
        // Create new profile
        const createData = {
          ...formData,
          user_id: clientUserId || user.id
        };
        response = await axios.post(`${API}/client-profiles`, createData);
      }

      setProfile(response.data);
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving profile:', error);
      setError(error.response?.data?.detail || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleArrayChange = (arrayName, index, field, value) => {
    const newArray = [...formData[arrayName]];
    if (typeof newArray[index] === 'object') {
      newArray[index] = { ...newArray[index], [field]: value };
    } else {
      newArray[index] = value;
    }
    setFormData({ ...formData, [arrayName]: newArray });
  };

  const addArrayItem = (arrayName, defaultItem = '') => {
    setFormData({
      ...formData,
      [arrayName]: [...formData[arrayName], defaultItem]
    });
  };

  const removeArrayItem = (arrayName, index) => {
    const newArray = formData[arrayName].filter((_, i) => i !== index);
    setFormData({ ...formData, [arrayName]: newArray });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="dashboard-card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-800">
            {isChaplainView ? 'Client Profile' : 'My Profile'}
          </h2>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="btn-primary"
              data-testid="edit-profile-btn"
            >
              {profile ? 'Edit Profile' : 'Create Profile'}
            </button>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-slate-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Basic Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Phone</label>
                <input
                  type="tel"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="form-input w-full"
                  disabled={!isEditing}
                  data-testid="phone-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Date of Birth</label>
                <input
                  type="date"
                  value={formData.date_of_birth || ''}
                  onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                  className="form-input w-full"
                  disabled={!isEditing}
                  data-testid="dob-input"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Address</label>
              <textarea
                value={formData.address || ''}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="form-input w-full"
                rows="3"
                disabled={!isEditing}
                data-testid="address-input"
              />
            </div>
          </div>

          {/* Emergency Contacts */}
          <div className="bg-slate-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Emergency Contacts</h3>
            {formData.emergency_contacts?.map((contact, index) => (
              <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 p-4 bg-white rounded">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={contact.name || ''}
                    onChange={(e) => handleArrayChange('emergency_contacts', index, 'name', e.target.value)}
                    className="form-input w-full text-sm"
                    disabled={!isEditing}
                    data-testid={`emergency-contact-name-${index}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Relationship</label>
                  <input
                    type="text"
                    value={contact.relationship || ''}
                    onChange={(e) => handleArrayChange('emergency_contacts', index, 'relationship', e.target.value)}
                    className="form-input w-full text-sm"
                    disabled={!isEditing}
                    data-testid={`emergency-contact-relationship-${index}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={contact.phone || ''}
                    onChange={(e) => handleArrayChange('emergency_contacts', index, 'phone', e.target.value)}
                    className="form-input w-full text-sm"
                    disabled={!isEditing}
                    data-testid={`emergency-contact-phone-${index}`}
                  />
                </div>
                <div className="flex items-end">
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => removeArrayItem('emergency_contacts', index)}
                      className="btn-secondary text-sm"
                      data-testid={`remove-emergency-contact-${index}`}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
            {isEditing && (
              <button
                type="button"
                onClick={() => addArrayItem('emergency_contacts', { name: '', relationship: '', phone: '', email: '' })}
                className="btn-secondary text-sm"
                data-testid="add-emergency-contact"
              >
                Add Emergency Contact
              </button>
            )}
          </div>

          {/* Medical Information */}
          <div className="bg-slate-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Medical Information</h3>
            
            {/* Medications */}
            <div className="mb-6">
              <h4 className="text-md font-medium text-slate-700 mb-3">Current Medications</h4>
              {formData.medications?.map((medication, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4 p-4 bg-white rounded">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Medication</label>
                    <input
                      type="text"
                      value={medication.name || ''}
                      onChange={(e) => handleArrayChange('medications', index, 'name', e.target.value)}
                      className="form-input w-full text-sm"
                      disabled={!isEditing}
                      data-testid={`medication-name-${index}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Dosage</label>
                    <input
                      type="text"
                      value={medication.dosage || ''}
                      onChange={(e) => handleArrayChange('medications', index, 'dosage', e.target.value)}
                      className="form-input w-full text-sm"
                      disabled={!isEditing}
                      data-testid={`medication-dosage-${index}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Frequency</label>
                    <input
                      type="text"
                      value={medication.frequency || ''}
                      onChange={(e) => handleArrayChange('medications', index, 'frequency', e.target.value)}
                      className="form-input w-full text-sm"
                      disabled={!isEditing}
                      data-testid={`medication-frequency-${index}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Prescribing Doctor</label>
                    <input
                      type="text"
                      value={medication.prescribing_doctor || ''}
                      onChange={(e) => handleArrayChange('medications', index, 'prescribing_doctor', e.target.value)}
                      className="form-input w-full text-sm"
                      disabled={!isEditing}
                      data-testid={`medication-doctor-${index}`}
                    />
                  </div>
                  <div className="flex items-end">
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => removeArrayItem('medications', index)}
                        className="btn-secondary text-sm"
                        data-testid={`remove-medication-${index}`}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {isEditing && (
                <button
                  type="button"
                  onClick={() => addArrayItem('medications', { name: '', dosage: '', frequency: '', prescribing_doctor: '', notes: '' })}
                  className="btn-secondary text-sm"
                  data-testid="add-medication"
                >
                  Add Medication
                </button>
              )}
            </div>

            {/* Medical Conditions & Allergies */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Medical Conditions</label>
                {formData.medical_conditions?.map((condition, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={condition || ''}
                      onChange={(e) => handleArrayChange('medical_conditions', index, null, e.target.value)}
                      className="form-input flex-1 text-sm"
                      disabled={!isEditing}
                      data-testid={`medical-condition-${index}`}
                    />
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => removeArrayItem('medical_conditions', index)}
                        className="btn-secondary text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => addArrayItem('medical_conditions', '')}
                    className="btn-secondary text-sm"
                  >
                    Add Condition
                  </button>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Allergies</label>
                {formData.allergies?.map((allergy, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={allergy || ''}
                      onChange={(e) => handleArrayChange('allergies', index, null, e.target.value)}
                      className="form-input flex-1 text-sm"
                      disabled={!isEditing}
                      data-testid={`allergy-${index}`}
                    />
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => removeArrayItem('allergies', index)}
                        className="btn-secondary text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => addArrayItem('allergies', '')}
                    className="btn-secondary text-sm"
                  >
                    Add Allergy
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Primary Physician</label>
              <input
                type="text"
                value={formData.primary_physician || ''}
                onChange={(e) => setFormData({ ...formData, primary_physician: e.target.value })}
                className="form-input w-full"
                disabled={!isEditing}
                data-testid="primary-physician-input"
              />
            </div>
          </div>

          {/* Previous Treatment History */}
          <div className="bg-slate-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Previous Treatment History</h3>
            {formData.previous_treatments?.map((treatment, index) => (
              <div key={index} className="mb-6 p-4 bg-white rounded">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Facility/Provider</label>
                    <input
                      type="text"
                      value={treatment.facility_or_provider || ''}
                      onChange={(e) => handleArrayChange('previous_treatments', index, 'facility_or_provider', e.target.value)}
                      className="form-input w-full text-sm"
                      disabled={!isEditing}
                      data-testid={`treatment-facility-${index}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Treatment Type</label>
                    <input
                      type="text"
                      value={treatment.treatment_type || ''}
                      onChange={(e) => handleArrayChange('previous_treatments', index, 'treatment_type', e.target.value)}
                      className="form-input w-full text-sm"
                      disabled={!isEditing}
                      data-testid={`treatment-type-${index}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Outcome</label>
                    <select
                      value={treatment.outcome || ''}
                      onChange={(e) => handleArrayChange('previous_treatments', index, 'outcome', e.target.value)}
                      className="form-input w-full text-sm"
                      disabled={!isEditing}
                      data-testid={`treatment-outcome-${index}`}
                    >
                      <option value="">Select outcome...</option>
                      <option value="improved">Improved</option>
                      <option value="stable">Stable</option>
                      <option value="needs continued care">Needs Continued Care</option>
                      <option value="completed successfully">Completed Successfully</option>
                      <option value="discontinued">Discontinued</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={treatment.start_date || ''}
                      onChange={(e) => handleArrayChange('previous_treatments', index, 'start_date', e.target.value)}
                      className="form-input w-full text-sm"
                      disabled={!isEditing}
                      data-testid={`treatment-start-${index}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
                    <input
                      type="date"
                      value={treatment.end_date || ''}
                      onChange={(e) => handleArrayChange('previous_treatments', index, 'end_date', e.target.value)}
                      className="form-input w-full text-sm"
                      disabled={!isEditing}
                      data-testid={`treatment-end-${index}`}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Referral Source</label>
                    <input
                      type="text"
                      value={treatment.referral_source || ''}
                      onChange={(e) => handleArrayChange('previous_treatments', index, 'referral_source', e.target.value)}
                      className="form-input w-full text-sm"
                      disabled={!isEditing}
                      data-testid={`treatment-referral-${index}`}
                    />
                  </div>
                </div>
                {isEditing && (
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeArrayItem('previous_treatments', index)}
                      className="btn-secondary text-sm"
                      data-testid={`remove-treatment-${index}`}
                    >
                      Remove Treatment
                    </button>
                  </div>
                )}
              </div>
            ))}
            {isEditing && (
              <button
                type="button"
                onClick={() => addArrayItem('previous_treatments', { 
                  facility_or_provider: '', 
                  treatment_type: '', 
                  start_date: '', 
                  end_date: '', 
                  outcome: '', 
                  referral_source: '', 
                  notes: '' 
                })}
                className="btn-secondary text-sm"
                data-testid="add-treatment"
              >
                Add Previous Treatment
              </button>
            )}
          </div>

          {/* Spiritual Information */}
          <div className="bg-slate-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Spiritual Care Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Denomination</label>
                <input
                  type="text"
                  value={formData.denomination || ''}
                  onChange={(e) => setFormData({ ...formData, denomination: e.target.value })}
                  className="form-input w-full"
                  disabled={!isEditing}
                  data-testid="denomination-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">How did you hear about our service?</label>
                <input
                  type="text"
                  value={formData.how_they_heard_about_service || ''}
                  onChange={(e) => setFormData({ ...formData, how_they_heard_about_service: e.target.value })}
                  className="form-input w-full"
                  disabled={!isEditing}
                  data-testid="heard-about-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Spiritual Background</label>
                <textarea
                  value={formData.spiritual_background || ''}
                  onChange={(e) => setFormData({ ...formData, spiritual_background: e.target.value })}
                  className="form-input w-full"
                  rows="3"
                  disabled={!isEditing}
                  data-testid="spiritual-background-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Presenting Concerns</label>
                <textarea
                  value={formData.presenting_concerns || ''}
                  onChange={(e) => setFormData({ ...formData, presenting_concerns: e.target.value })}
                  className="form-input w-full"
                  rows="3"
                  disabled={!isEditing}
                  data-testid="presenting-concerns-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Goals for Spiritual Care</label>
                <textarea
                  value={formData.goals_for_spiritual_care || ''}
                  onChange={(e) => setFormData({ ...formData, goals_for_spiritual_care: e.target.value })}
                  className="form-input w-full"
                  rows="3"
                  disabled={!isEditing}
                  data-testid="goals-input"
                />
              </div>
            </div>
          </div>

          {/* Action buttons */}
          {isEditing && (
            <div className="flex gap-4 justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  if (profile) {
                    setFormData(initializeFormData(profile));
                  } else {
                    setFormData(initializeFormData());
                  }
                }}
                className="btn-secondary"
                data-testid="cancel-btn"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary flex items-center"
                data-testid="save-profile-btn"
              >
                {saving ? <div className="loading-spinner mr-2"></div> : null}
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default ClientProfile;