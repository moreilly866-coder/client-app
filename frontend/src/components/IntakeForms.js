import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../App';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const IntakeForms = ({ sessionType, isAdolescent, onFormComplete }) => {
  const [formData, setFormData] = useState({});
  const [sessionQuestions, setSessionQuestions] = useState({ adult: [], adolescent: [] });
  const [currentSection, setCurrentSection] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formId, setFormId] = useState(null);
  const { user } = useAuth();

  const adultSections = [
    { key: 'demographics', title: 'Basic Demographics', icon: '👤' },
    { key: 'concerns', title: 'Presenting Concerns & Goals', icon: '🎯' },
    { key: 'mental_health', title: 'Mental Health History', icon: '🧠' },
    { key: 'spiritual', title: 'Spiritual/Religious Background', icon: '✨' },
    { key: 'relationships', title: 'Support Systems & Relationships', icon: '💝' },
    { key: 'safety', title: 'Crisis History & Safety Assessment', icon: '🛡️' },
    { key: 'session_specific', title: 'Session-Specific Questions', icon: '📋' }
  ];

  const adolescentSections = [
    { key: 'basic_info', title: 'Basic Information', icon: '👤' },
    { key: 'school', title: 'School & Academic Concerns', icon: '📚' },
    { key: 'family', title: 'Family Dynamics', icon: '👨‍👩‍👧‍👦' },
    { key: 'peers', title: 'Peer Relationships', icon: '👥' },
    { key: 'emotional', title: 'Behavioral & Emotional Concerns', icon: '💭' },
    { key: 'spiritual_simple', title: 'Spiritual Assessment', icon: '✨' },
    { key: 'session_specific', title: 'Session-Specific Questions', icon: '📋' }
  ];

  const sections = isAdolescent ? adolescentSections : adultSections;

  useEffect(() => {
    fetchSessionQuestions();
    initializeFormData();
  }, [sessionType, isAdolescent]);

  const fetchSessionQuestions = async () => {
    try {
      const response = await axios.get(`${API}/intake-forms/session-questions/${sessionType}`);
      setSessionQuestions(response.data);
    } catch (error) {
      console.error('Error fetching session questions:', error);
    }
  };

  const initializeFormData = () => {
    const initialData = {
      // Common fields
      session_type: sessionType,
      
      // Initialize with empty values based on form type
      ...(isAdolescent ? {
        parent_guardian_info: [{ name: '', relationship: 'parent', phone: '', email: '', address: '', occupation: '', is_primary_contact: true }]
      } : {
        emergency_contact: { name: '', relationship: '', phone: '', email: '' }
      }),
      
      session_specific_responses: {}
    };
    setFormData(initialData);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleArrayInputChange = (arrayField, index, subField, value) => {
    setFormData(prev => ({
      ...prev,
      [arrayField]: prev[arrayField]?.map((item, i) => 
        i === index ? { ...item, [subField]: value } : item
      ) || []
    }));
  };

  const addArrayItem = (arrayField, defaultItem) => {
    setFormData(prev => ({
      ...prev,
      [arrayField]: [...(prev[arrayField] || []), defaultItem]
    }));
  };

  const removeArrayItem = (arrayField, index) => {
    setFormData(prev => ({
      ...prev,
      [arrayField]: prev[arrayField]?.filter((_, i) => i !== index) || []
    }));
  };

  const handleSessionSpecificChange = (questionKey, value) => {
    setFormData(prev => ({
      ...prev,
      session_specific_responses: {
        ...prev.session_specific_responses,
        [questionKey]: value
      }
    }));
  };

  const saveForm = async (status = 'in_progress') => {
    setSaving(true);
    setError('');

    try {
      const payload = {
        session_type: sessionType,
        is_adolescent: isAdolescent,
        form_data: {
          ...formData,
          status: status
        }
      };

      let response;
      if (formId) {
        // Update existing form
        response = await axios.put(`${API}/intake-forms/${formId}`, {
          form_data: formData,
          status: status
        });
      } else {
        // Create new form
        response = await axios.post(`${API}/intake-forms`, payload);
        setFormId(response.data.intake_form_id);
      }

      if (status === 'completed' && onFormComplete) {
        onFormComplete(formId || response.data.intake_form_id);
      }

    } catch (error) {
      console.error('Error saving form:', error);
      setError(error.response?.data?.detail || 'Failed to save form');
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    await saveForm('in_progress');
    if (currentSection < sections.length - 1) {
      setCurrentSection(currentSection + 1);
    }
  };

  const handlePrevious = () => {
    if (currentSection > 0) {
      setCurrentSection(currentSection - 1);
    }
  };

  const handleSubmit = async () => {
    await saveForm('completed');
  };

  const renderAdultDemographics = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Age</label>
          <input
            type="number"
            value={formData.age || ''}
            onChange={(e) => handleInputChange('age', parseInt(e.target.value) || null)}
            className="form-input w-full"
            data-testid="age-input"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Date of Birth</label>
          <input
            type="date"
            value={formData.date_of_birth || ''}
            onChange={(e) => handleInputChange('date_of_birth', e.target.value)}
            className="form-input w-full"
            data-testid="dob-input"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Gender</label>
          <select
            value={formData.gender || ''}
            onChange={(e) => handleInputChange('gender', e.target.value)}
            className="form-input w-full"
            data-testid="gender-select"
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="non-binary">Non-binary</option>
            <option value="prefer-not-to-say">Prefer not to say</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Marital Status</label>
          <select
            value={formData.marital_status || ''}
            onChange={(e) => handleInputChange('marital_status', e.target.value)}
            className="form-input w-full"
            data-testid="marital-status-select"
          >
            <option value="">Select status</option>
            <option value="single">Single</option>
            <option value="married">Married</option>
            <option value="divorced">Divorced</option>
            <option value="separated">Separated</option>
            <option value="widowed">Widowed</option>
            <option value="partnered">Partnered</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Occupation</label>
          <input
            type="text"
            value={formData.occupation || ''}
            onChange={(e) => handleInputChange('occupation', e.target.value)}
            className="form-input w-full"
            data-testid="occupation-input"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Employer</label>
          <input
            type="text"
            value={formData.employer || ''}
            onChange={(e) => handleInputChange('employer', e.target.value)}
            className="form-input w-full"
            data-testid="employer-input"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Education Level</label>
        <select
          value={formData.education_level || ''}
          onChange={(e) => handleInputChange('education_level', e.target.value)}
          className="form-input w-full"
          data-testid="education-select"
        >
          <option value="">Select education level</option>
          <option value="high-school">High School</option>
          <option value="some-college">Some College</option>
          <option value="associates">Associate's Degree</option>
          <option value="bachelors">Bachelor's Degree</option>
          <option value="masters">Master's Degree</option>
          <option value="doctorate">Doctorate</option>
        </select>
      </div>

      {/* Emergency Contact */}
      <div className="bg-slate-50 p-4 rounded-lg">
        <h4 className="font-medium text-slate-700 mb-4">Emergency Contact</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Name</label>
            <input
              type="text"
              value={formData.emergency_contact?.name || ''}
              onChange={(e) => handleInputChange('emergency_contact', {
                ...formData.emergency_contact,
                name: e.target.value
              })}
              className="form-input w-full"
              data-testid="emergency-name-input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Relationship</label>
            <input
              type="text"
              value={formData.emergency_contact?.relationship || ''}
              onChange={(e) => handleInputChange('emergency_contact', {
                ...formData.emergency_contact,
                relationship: e.target.value
              })}
              className="form-input w-full"
              data-testid="emergency-relationship-input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Phone</label>
            <input
              type="tel"
              value={formData.emergency_contact?.phone || ''}
              onChange={(e) => handleInputChange('emergency_contact', {
                ...formData.emergency_contact,
                phone: e.target.value
              })}
              className="form-input w-full"
              data-testid="emergency-phone-input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
            <input
              type="email"
              value={formData.emergency_contact?.email || ''}
              onChange={(e) => handleInputChange('emergency_contact', {
                ...formData.emergency_contact,
                email: e.target.value
              })}
              className="form-input w-full"
              data-testid="emergency-email-input"
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderAdultConcerns = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          What are your primary concerns that brought you to counseling?
        </label>
        <textarea
          value={formData.primary_concerns || ''}
          onChange={(e) => handleInputChange('primary_concerns', e.target.value)}
          className="form-input w-full"
          rows="4"
          data-testid="primary-concerns-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          When did these concerns start?
        </label>
        <input
          type="text"
          value={formData.when_concerns_started || ''}
          onChange={(e) => handleInputChange('when_concerns_started', e.target.value)}
          className="form-input w-full"
          placeholder="e.g., 6 months ago, after job loss, etc."
          data-testid="concerns-started-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          What triggered or contributed to these concerns?
        </label>
        <textarea
          value={formData.what_triggered_concerns || ''}
          onChange={(e) => handleInputChange('what_triggered_concerns', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="triggers-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          How do these concerns affect your daily life?
        </label>
        <textarea
          value={formData.how_concerns_affect_daily_life || ''}
          onChange={(e) => handleInputChange('how_concerns_affect_daily_life', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="daily-life-impact-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          What are your goals for counseling?
        </label>
        <textarea
          value={formData.goals_for_counseling || ''}
          onChange={(e) => handleInputChange('goals_for_counseling', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="counseling-goals-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          What do you expect from your chaplain?
        </label>
        <textarea
          value={formData.expectations_from_chaplain || ''}
          onChange={(e) => handleInputChange('expectations_from_chaplain', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="chaplain-expectations-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Have you had counseling before? If so, what was helpful or unhelpful?
        </label>
        <textarea
          value={formData.previous_counseling_helpful || ''}
          onChange={(e) => handleInputChange('previous_counseling_helpful', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="previous-counseling-input"
        />
      </div>
    </div>
  );

  const renderAdultMentalHealth = () => (
    <div className="space-y-6">
      <div>
        <label className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={formData.previous_mental_health_treatment || false}
            onChange={(e) => handleInputChange('previous_mental_health_treatment', e.target.checked)}
            className="mr-3"
            data-testid="previous-treatment-checkbox"
          />
          <span className="text-sm font-medium text-slate-700">
            I have had previous mental health treatment
          </span>
        </label>

        {formData.previous_mental_health_treatment && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Please describe your previous treatment
            </label>
            <textarea
              value={formData.previous_treatment_details || ''}
              onChange={(e) => handleInputChange('previous_treatment_details', e.target.value)}
              className="form-input w-full"
              rows="3"
              data-testid="treatment-details-input"
            />
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Current medications (list all medications you're taking)
        </label>
        <textarea
          value={formData.current_medications?.join('\n') || ''}
          onChange={(e) => handleInputChange('current_medications', e.target.value.split('\n').filter(med => med.trim()))}
          className="form-input w-full"
          rows="4"
          placeholder="Enter each medication on a new line"
          data-testid="medications-input"
        />
      </div>

      <div>
        <label className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={formData.psychiatric_hospitalizations || false}
            onChange={(e) => handleInputChange('psychiatric_hospitalizations', e.target.checked)}
            className="mr-3"
            data-testid="hospitalization-checkbox"
          />
          <span className="text-sm font-medium text-slate-700">
            I have been hospitalized for psychiatric reasons
          </span>
        </label>

        {formData.psychiatric_hospitalizations && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Please provide details about hospitalizations
            </label>
            <textarea
              value={formData.hospitalization_details || ''}
              onChange={(e) => handleInputChange('hospitalization_details', e.target.value)}
              className="form-input w-full"
              rows="3"
              data-testid="hospitalization-details-input"
            />
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Family mental health history (depression, anxiety, suicide, etc.)
        </label>
        <textarea
          value={formData.family_mental_health_history || ''}
          onChange={(e) => handleInputChange('family_mental_health_history', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="family-history-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Substance use history (alcohol, drugs, tobacco)
        </label>
        <textarea
          value={formData.substance_use_history || ''}
          onChange={(e) => handleInputChange('substance_use_history', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="substance-history-input"
        />
      </div>
    </div>
  );

  const renderAdultSpiritual = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Religious denomination or spiritual tradition
        </label>
        <input
          type="text"
          value={formData.religious_denomination || ''}
          onChange={(e) => handleInputChange('religious_denomination', e.target.value)}
          className="form-input w-full"
          data-testid="denomination-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          How important is faith in your life? (1 = not important, 10 = extremely important)
        </label>
        <input
          type="range"
          min="1"
          max="10"
          value={formData.importance_of_faith || 5}
          onChange={(e) => handleInputChange('importance_of_faith', parseInt(e.target.value))}
          className="w-full"
          data-testid="faith-importance-slider"
        />
        <div className="text-center text-sm text-slate-600 mt-1">
          Current value: {formData.importance_of_faith || 5}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Spiritual practices (prayer, meditation, scripture reading, etc.)
        </label>
        <textarea
          value={formData.spiritual_practices?.join('\n') || ''}
          onChange={(e) => handleInputChange('spiritual_practices', e.target.value.split('\n').filter(practice => practice.trim()))}
          className="form-input w-full"
          rows="3"
          placeholder="Enter each practice on a new line"
          data-testid="spiritual-practices-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Church or community involvement
        </label>
        <textarea
          value={formData.church_involvement || ''}
          onChange={(e) => handleInputChange('church_involvement', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="church-involvement-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Current spiritual struggles or questions
        </label>
        <textarea
          value={formData.spiritual_struggles || ''}
          onChange={(e) => handleInputChange('spiritual_struggles', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="spiritual-struggles-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          How does your faith help you cope with difficulties?
        </label>
        <textarea
          value={formData.how_faith_helps_coping || ''}
          onChange={(e) => handleInputChange('how_faith_helps_coping', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="faith-coping-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Spiritual goals for counseling
        </label>
        <textarea
          value={formData.spiritual_goals || ''}
          onChange={(e) => handleInputChange('spiritual_goals', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="spiritual-goals-input"
        />
      </div>
    </div>
  );

  const renderAdultRelationships = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          How would you describe your marital/romantic relationship?
        </label>
        <textarea
          value={formData.marital_relationship_quality || ''}
          onChange={(e) => handleInputChange('marital_relationship_quality', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="marital-relationship-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Describe your family relationships
        </label>
        <textarea
          value={formData.family_relationships || ''}
          onChange={(e) => handleInputChange('family_relationships', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="family-relationships-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Close friendships and social support
        </label>
        <textarea
          value={formData.close_friendships || ''}
          onChange={(e) => handleInputChange('close_friendships', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="friendships-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Work relationships
        </label>
        <textarea
          value={formData.work_relationships || ''}
          onChange={(e) => handleInputChange('work_relationships', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="work-relationships-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Community involvement
        </label>
        <textarea
          value={formData.community_involvement || ''}
          onChange={(e) => handleInputChange('community_involvement', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="community-involvement-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Who provides you with support when you need it?
        </label>
        <textarea
          value={formData.who_provides_support || ''}
          onChange={(e) => handleInputChange('who_provides_support', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="support-providers-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Current relationship challenges
        </label>
        <textarea
          value={formData.relationship_challenges || ''}
          onChange={(e) => handleInputChange('relationship_challenges', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="relationship-challenges-input"
        />
      </div>
    </div>
  );

  const renderAdultSafety = () => (
    <div className="space-y-6">
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
        <h4 className="text-yellow-800 font-medium mb-2">Safety Assessment</h4>
        <p className="text-yellow-700 text-sm">
          Your honest answers to these questions help us provide the best care and ensure your safety.
          All information is confidential unless there is immediate danger.
        </p>
      </div>

      <div>
        <label className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={formData.thoughts_of_self_harm || false}
            onChange={(e) => handleInputChange('thoughts_of_self_harm', e.target.checked)}
            className="mr-3"
            data-testid="self-harm-checkbox"
          />
          <span className="text-sm font-medium text-slate-700">
            I have had thoughts of harming myself
          </span>
        </label>
      </div>

      <div>
        <label className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={formData.thoughts_of_harming_others || false}
            onChange={(e) => handleInputChange('thoughts_of_harming_others', e.target.checked)}
            className="mr-3"
            data-testid="harm-others-checkbox"
          />
          <span className="text-sm font-medium text-slate-700">
            I have had thoughts of harming others
          </span>
        </label>
      </div>

      <div>
        <label className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={formData.previous_suicide_attempts || false}
            onChange={(e) => handleInputChange('previous_suicide_attempts', e.target.checked)}
            className="mr-3"
            data-testid="suicide-attempts-checkbox"
          />
          <span className="text-sm font-medium text-slate-700">
            I have previously attempted suicide
          </span>
        </label>
      </div>

      <div>
        <label className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={formData.domestic_violence_history || false}
            onChange={(e) => handleInputChange('domestic_violence_history', e.target.checked)}
            className="mr-3"
            data-testid="domestic-violence-checkbox"
          />
          <span className="text-sm font-medium text-slate-700">
            I have experienced domestic violence
          </span>
        </label>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Current safety concerns
        </label>
        <textarea
          value={formData.current_safety_concerns || ''}
          onChange={(e) => handleInputChange('current_safety_concerns', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="safety-concerns-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Trauma history (if comfortable sharing)
        </label>
        <textarea
          value={formData.trauma_history || ''}
          onChange={(e) => handleInputChange('trauma_history', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="trauma-history-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Current major stressors
        </label>
        <textarea
          value={formData.current_stressors || ''}
          onChange={(e) => handleInputChange('current_stressors', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="stressors-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          How do you typically cope with stress or difficult situations?
        </label>
        <textarea
          value={formData.coping_strategies || ''}
          onChange={(e) => handleInputChange('coping_strategies', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="coping-strategies-input"
        />
      </div>
    </div>
  );

  const renderSessionSpecificQuestions = () => {
    const questions = isAdolescent ? sessionQuestions.adolescent : sessionQuestions.adult;
    
    return (
      <div className="space-y-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h4 className="text-blue-800 font-medium mb-2">Session-Specific Questions</h4>
          <p className="text-blue-700 text-sm">
            These questions are specifically related to your chosen session type to help us better understand your needs.
          </p>
        </div>

        {questions.map((question, index) => (
          <div key={question.key}>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              {question.question}
            </label>
            
            {question.type === 'textarea' && (
              <textarea
                value={formData.session_specific_responses?.[question.key] || ''}
                onChange={(e) => handleSessionSpecificChange(question.key, e.target.value)}
                className="form-input w-full"
                rows="3"
                data-testid={`session-question-${question.key}`}
              />
            )}
            
            {question.type === 'text' && (
              <input
                type="text"
                value={formData.session_specific_responses?.[question.key] || ''}
                onChange={(e) => handleSessionSpecificChange(question.key, e.target.value)}
                className="form-input w-full"
                data-testid={`session-question-${question.key}`}
              />
            )}
            
            {question.type === 'select' && (
              <select
                value={formData.session_specific_responses?.[question.key] || ''}
                onChange={(e) => handleSessionSpecificChange(question.key, e.target.value)}
                className="form-input w-full"
                data-testid={`session-question-${question.key}`}
              >
                <option value="">Select an option</option>
                {question.options?.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            )}
            
            {question.type === 'yes_no' && (
              <div className="space-x-4">
                <label className="inline-flex items-center">
                  <input
                    type="radio"
                    name={question.key}
                    value="yes"
                    checked={formData.session_specific_responses?.[question.key] === 'yes'}
                    onChange={(e) => handleSessionSpecificChange(question.key, e.target.value)}
                    className="mr-2"
                  />
                  Yes
                </label>
                <label className="inline-flex items-center">
                  <input
                    type="radio"
                    name={question.key}
                    value="no"
                    checked={formData.session_specific_responses?.[question.key] === 'no'}
                    onChange={(e) => handleSessionSpecificChange(question.key, e.target.value)}
                    className="mr-2"
                  />
                  No
                </label>
              </div>
            )}
            
            {question.type === 'scale' && (
              <div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={formData.session_specific_responses?.[question.key] || 5}
                  onChange={(e) => handleSessionSpecificChange(question.key, parseInt(e.target.value))}
                  className="w-full"
                  data-testid={`session-question-${question.key}`}
                />
                <div className="text-center text-sm text-slate-600 mt-1">
                  {question.scale}: {formData.session_specific_responses?.[question.key] || 5}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderAdolescentBasicInfo = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Age</label>
          <input
            type="number"
            value={formData.age || ''}
            onChange={(e) => handleInputChange('age', parseInt(e.target.value) || null)}
            className="form-input w-full"
            data-testid="adolescent-age-input"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Grade</label>
          <select
            value={formData.grade || ''}
            onChange={(e) => handleInputChange('grade', e.target.value)}
            className="form-input w-full"
            data-testid="grade-select"
          >
            <option value="">Select grade</option>
            {[6, 7, 8, 9, 10, 11, 12].map(grade => (
              <option key={grade} value={grade}>{grade}th Grade</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">School</label>
        <input
          type="text"
          value={formData.school || ''}
          onChange={(e) => handleInputChange('school', e.target.value)}
          className="form-input w-full"
          data-testid="school-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Living Situation</label>
        <select
          value={formData.living_situation || ''}
          onChange={(e) => handleInputChange('living_situation', e.target.value)}
          className="form-input w-full"
          data-testid="living-situation-select"
        >
          <option value="">Select living situation</option>
          <option value="both-parents">Lives with both parents</option>
          <option value="mother-only">Lives with mother only</option>
          <option value="father-only">Lives with father only</option>
          <option value="shared-custody">Shared custody</option>
          <option value="guardian">Lives with guardian</option>
          <option value="other">Other arrangement</option>
        </select>
      </div>

      {/* Parent/Guardian Information */}
      <div className="bg-slate-50 p-4 rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-medium text-slate-700">Parent/Guardian Information</h4>
          <button
            type="button"
            onClick={() => addArrayItem('parent_guardian_info', {
              name: '', relationship: 'parent', phone: '', email: '', address: '', occupation: '', is_primary_contact: false
            })}
            className="btn-secondary text-sm"
            data-testid="add-parent-guardian"
          >
            Add Parent/Guardian
          </button>
        </div>

        {formData.parent_guardian_info?.map((parent, index) => (
          <div key={index} className="mb-6 p-4 bg-white rounded border">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Name</label>
                <input
                  type="text"
                  value={parent.name}
                  onChange={(e) => handleArrayInputChange('parent_guardian_info', index, 'name', e.target.value)}
                  className="form-input w-full"
                  data-testid={`parent-name-${index}`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Relationship</label>
                <select
                  value={parent.relationship}
                  onChange={(e) => handleArrayInputChange('parent_guardian_info', index, 'relationship', e.target.value)}
                  className="form-input w-full"
                  data-testid={`parent-relationship-${index}`}
                >
                  <option value="parent">Parent</option>
                  <option value="stepparent">Stepparent</option>
                  <option value="guardian">Guardian</option>
                  <option value="grandparent">Grandparent</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Phone</label>
                <input
                  type="tel"
                  value={parent.phone}
                  onChange={(e) => handleArrayInputChange('parent_guardian_info', index, 'phone', e.target.value)}
                  className="form-input w-full"
                  data-testid={`parent-phone-${index}`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
                <input
                  type="email"
                  value={parent.email}
                  onChange={(e) => handleArrayInputChange('parent_guardian_info', index, 'email', e.target.value)}
                  className="form-input w-full"
                  data-testid={`parent-email-${index}`}
                />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={parent.is_primary_contact}
                  onChange={(e) => handleArrayInputChange('parent_guardian_info', index, 'is_primary_contact', e.target.checked)}
                  className="mr-2"
                />
                <span className="text-sm text-slate-700">Primary contact</span>
              </label>
              {index > 0 && (
                <button
                  type="button"
                  onClick={() => removeArrayItem('parent_guardian_info', index)}
                  className="btn-secondary text-sm"
                  data-testid={`remove-parent-${index}`}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAdolescentSchool = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          How would you describe your academic performance?
        </label>
        <select
          value={formData.academic_performance || ''}
          onChange={(e) => handleInputChange('academic_performance', e.target.value)}
          className="form-input w-full"
          data-testid="academic-performance-select"
        >
          <option value="">Select performance level</option>
          <option value="excellent">Excellent (A's)</option>
          <option value="good">Good (B's)</option>
          <option value="average">Average (C's)</option>
          <option value="below-average">Below Average (D's)</option>
          <option value="struggling">Struggling (F's)</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          What are your favorite subjects?
        </label>
        <input
          type="text"
          value={formData.favorite_subjects || ''}
          onChange={(e) => handleInputChange('favorite_subjects', e.target.value)}
          className="form-input w-full"
          data-testid="favorite-subjects-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          What subjects do you find most challenging?
        </label>
        <input
          type="text"
          value={formData.challenging_subjects || ''}
          onChange={(e) => handleInputChange('challenging_subjects', e.target.value)}
          className="form-input w-full"
          data-testid="challenging-subjects-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Are there any behavior concerns at school?
        </label>
        <textarea
          value={formData.school_behavior_concerns || ''}
          onChange={(e) => handleInputChange('school_behavior_concerns', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="behavior-concerns-input"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          How would you describe your relationships with teachers?
        </label>
        <textarea
          value={formData.teacher_relationships || ''}
          onChange={(e) => handleInputChange('teacher_relationships', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="teacher-relationships-input"
        />
      </div>

      <div>
        <label className="flex items-center mb-4">
          <input
            type="checkbox"
            checked={formData.school_attendance_issues || false}
            onChange={(e) => handleInputChange('school_attendance_issues', e.target.checked)}
            className="mr-3"
            data-testid="attendance-issues-checkbox"
          />
          <span className="text-sm font-medium text-slate-700">
            I have attendance issues at school
          </span>
        </label>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Do you have any learning difficulties or receive special support services?
        </label>
        <textarea
          value={formData.learning_difficulties || ''}
          onChange={(e) => handleInputChange('learning_difficulties', e.target.value)}
          className="form-input w-full"
          rows="3"
          data-testid="learning-difficulties-input"
        />
      </div>
    </div>
  );

  const renderCurrentSection = () => {
    const section = sections[currentSection];
    
    switch (section.key) {
      // Adult sections
      case 'demographics':
        return renderAdultDemographics();
      case 'concerns':
        return renderAdultConcerns();
      case 'mental_health':
        return renderAdultMentalHealth();
      case 'spiritual':
        return renderAdultSpiritual();
      case 'relationships':
        return renderAdultRelationships();
      case 'safety':
        return renderAdultSafety();
      
      // Adolescent sections
      case 'basic_info':
        return renderAdolescentBasicInfo();
      case 'school':
        return renderAdolescentSchool();
      
      // Common sections
      case 'session_specific':
        return renderSessionSpecificQuestions();
        
      default:
        return (
          <div className="text-center py-8">
            <p className="text-slate-600">
              This section is under development. Please continue to the next section.
            </p>
          </div>
        );
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="dashboard-card">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-800 mb-2">
            {isAdolescent ? 'Adolescent' : 'Adult'} Intake Form
          </h1>
          <p className="text-slate-600">
            Complete this form to help us provide the best spiritual care for you.
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm font-medium text-slate-700">
              Section {currentSection + 1} of {sections.length}
            </span>
            <span className="text-sm text-slate-600">
              {Math.round(((currentSection + 1) / sections.length) * 100)}% Complete
            </span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div 
              className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentSection + 1) / sections.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Section Navigation */}
        <div className="flex flex-wrap gap-2 mb-8">
          {sections.map((section, index) => (
            <button
              key={section.key}
              onClick={() => setCurrentSection(index)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                index === currentSection
                  ? 'bg-indigo-600 text-white'
                  : index < currentSection
                  ? 'bg-green-100 text-green-800'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
              data-testid={`section-nav-${section.key}`}
            >
              <span className="mr-1">{section.icon}</span>
              {section.title}
            </button>
          ))}
        </div>

        {/* Current Section */}
        <div className="mb-8">
          <div className="flex items-center mb-6">
            <span className="text-2xl mr-3">{sections[currentSection].icon}</span>
            <h2 className="text-xl font-semibold text-slate-800">
              {sections[currentSection].title}
            </h2>
          </div>
          
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {renderCurrentSection()}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={currentSection === 0}
            className="btn-secondary"
            data-testid="previous-btn"
          >
            Previous
          </button>

          <div className="flex space-x-4">
            <button
              type="button"
              onClick={() => saveForm('in_progress')}
              disabled={saving}
              className="btn-secondary flex items-center"
              data-testid="save-progress-btn"
            >
              {saving ? <div className="loading-spinner mr-2"></div> : null}
              {saving ? 'Saving...' : 'Save Progress'}
            </button>

            {currentSection < sections.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="btn-primary"
                data-testid="next-btn"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving}
                className="btn-primary flex items-center"
                data-testid="submit-intake-btn"
              >
                {saving ? <div className="loading-spinner mr-2"></div> : null}
                {saving ? 'Submitting...' : 'Complete Intake Form'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntakeForms;