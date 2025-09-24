from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import bcrypt
from enum import Str, Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = os.environ.get("SECRET_KEY", "your-secret-key-here-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user)

# Enums
class SessionType(str, Enum):
    RELATIONSHIP_FAMILY_MARRIAGE_COUNSELING = "relationship_family_marriage_counseling"
    RELATIONSHIP_FAMILY_FAMILY_CONFLICT = "relationship_family_family_conflict"
    RELATIONSHIP_FAMILY_PARENTING_SUPPORT = "relationship_family_parenting_support"
    RELATIONSHIP_FAMILY_DIVORCE_SEPARATION = "relationship_family_divorce_separation"
    INDIVIDUAL_STRESS_MANAGEMENT = "individual_stress_management"
    INDIVIDUAL_GRIEF_LOSS = "individual_grief_loss"
    INDIVIDUAL_LIFE_TRANSITIONS = "individual_life_transitions"
    INDIVIDUAL_SELF_ESTEEM_IDENTITY = "individual_self_esteem_identity"
    YOUTH_SCHOOL_STRESS = "youth_school_stress"
    YOUTH_BULLYING = "youth_bullying"
    YOUTH_BEHAVIORAL_CHALLENGES = "youth_behavioral_challenges"
    YOUTH_EMOTIONAL_REGULATION = "youth_emotional_regulation"
    WORK_BURNOUT = "work_burnout"
    WORK_CAREER_COACHING = "work_career_coaching"
    WORK_WORKPLACE_CONFLICT = "work_workplace_conflict"
    WORK_LIFE_BALANCE = "work_life_balance"

class AppointmentStatus(str, Enum):
    REQUESTED = "requested"
    APPROVED = "approved"
    DECLINED = "declined"
    CANCELLED = "cancelled"
    COMPLETED = "completed"

class IntakeFormStatus(str, Enum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    REVIEWED = "reviewed"

# Base Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    first_name: str
    last_name: str
    role: str  # "chaplain" or "client"
    hashed_password: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    role: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

# Intake Form Models
class EmergencyContact(BaseModel):
    name: str
    relationship: str
    phone: str
    email: Optional[str] = None

class ParentGuardianInfo(BaseModel):
    name: str
    relationship: str  # "parent", "guardian", "stepparent"
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    occupation: Optional[str] = None
    is_primary_contact: bool = False

class AdultIntakeForm(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    session_type: SessionType
    status: IntakeFormStatus = IntakeFormStatus.NOT_STARTED
    
    # Basic Demographics
    age: Optional[int] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    marital_status: Optional[str] = None
    occupation: Optional[str] = None
    employer: Optional[str] = None
    education_level: Optional[str] = None
    emergency_contact: Optional[EmergencyContact] = None
    
    # Presenting Concerns and Goals
    primary_concerns: Optional[str] = None
    when_concerns_started: Optional[str] = None
    what_triggered_concerns: Optional[str] = None
    how_concerns_affect_daily_life: Optional[str] = None
    previous_counseling_helpful: Optional[str] = None
    goals_for_counseling: Optional[str] = None
    expectations_from_chaplain: Optional[str] = None
    
    # Mental Health History
    previous_mental_health_treatment: Optional[bool] = None
    previous_treatment_details: Optional[str] = None
    current_medications: List[str] = []
    psychiatric_hospitalizations: Optional[bool] = None
    hospitalization_details: Optional[str] = None
    family_mental_health_history: Optional[str] = None
    substance_use_history: Optional[str] = None
    
    # Spiritual/Religious Background
    religious_denomination: Optional[str] = None
    importance_of_faith: Optional[int] = None  # 1-10 scale
    spiritual_practices: List[str] = []
    church_involvement: Optional[str] = None
    spiritual_struggles: Optional[str] = None
    how_faith_helps_coping: Optional[str] = None
    spiritual_goals: Optional[str] = None
    
    # Support Systems and Relationships
    marital_relationship_quality: Optional[str] = None
    family_relationships: Optional[str] = None
    close_friendships: Optional[str] = None
    work_relationships: Optional[str] = None
    community_involvement: Optional[str] = None
    who_provides_support: Optional[str] = None
    relationship_challenges: Optional[str] = None
    
    # Crisis History and Safety Assessment
    thoughts_of_self_harm: Optional[bool] = None
    thoughts_of_harming_others: Optional[bool] = None
    previous_suicide_attempts: Optional[bool] = None
    current_safety_concerns: Optional[str] = None
    domestic_violence_history: Optional[bool] = None
    trauma_history: Optional[str] = None
    current_stressors: Optional[str] = None
    coping_strategies: Optional[str] = None
    
    # Session-Specific Questions (populated based on session type)
    session_specific_responses: Dict[str, Any] = {}
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None

class AdolescentIntakeForm(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    session_type: SessionType
    status: IntakeFormStatus = IntakeFormStatus.NOT_STARTED
    
    # Basic Information
    age: Optional[int] = None
    date_of_birth: Optional[str] = None
    grade: Optional[str] = None
    school: Optional[str] = None
    parent_guardian_info: List[ParentGuardianInfo] = []
    living_situation: Optional[str] = None
    
    # School and Academic Concerns
    academic_performance: Optional[str] = None
    favorite_subjects: Optional[str] = None
    challenging_subjects: Optional[str] = None
    school_behavior_concerns: Optional[str] = None
    teacher_relationships: Optional[str] = None
    school_attendance_issues: Optional[bool] = None
    learning_difficulties: Optional[str] = None
    school_support_services: Optional[str] = None
    
    # Family Dynamics and Relationships
    family_structure: Optional[str] = None
    relationship_with_parents: Optional[str] = None
    sibling_relationships: Optional[str] = None
    family_communication: Optional[str] = None
    family_conflicts: Optional[str] = None
    family_support_level: Optional[str] = None
    family_changes_recently: Optional[str] = None
    
    # Peer Relationships and Social Issues
    close_friends: Optional[str] = None
    peer_conflicts: Optional[str] = None
    bullying_experiences: Optional[str] = None
    social_media_concerns: Optional[str] = None
    extracurricular_activities: Optional[str] = None
    peer_pressure_issues: Optional[str] = None
    
    # Behavioral and Emotional Concerns
    mood_concerns: Optional[str] = None
    anxiety_concerns: Optional[str] = None
    anger_management: Optional[str] = None
    behavioral_problems: Optional[str] = None
    sleep_patterns: Optional[str] = None
    eating_habits: Optional[str] = None
    self_harm_concerns: Optional[bool] = None
    risky_behaviors: Optional[str] = None
    
    # Simplified Spiritual Assessment
    religious_background: Optional[str] = None
    church_attendance: Optional[str] = None
    spiritual_questions: Optional[str] = None
    prayer_life: Optional[str] = None
    spiritual_support_desired: Optional[str] = None
    
    # Goals and Expectations
    teen_goals_for_counseling: Optional[str] = None
    parent_goals_for_teen: Optional[str] = None
    what_teen_wants_to_change: Optional[str] = None
    
    # Session-Specific Questions
    session_specific_responses: Dict[str, Any] = {}
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None

class IntakeFormCreate(BaseModel):
    session_type: SessionType
    is_adolescent: bool
    form_data: Dict[str, Any]

class IntakeFormUpdate(BaseModel):
    form_data: Dict[str, Any]
    status: Optional[IntakeFormStatus] = None

# Existing models (keeping all previous models)
class Medication(BaseModel):
    name: str
    dosage: str
    frequency: str
    prescribing_doctor: Optional[str] = None
    notes: Optional[str] = None

class PreviousTreatment(BaseModel):
    facility_or_provider: str
    treatment_type: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    duration_months: Optional[int] = None
    outcome: str
    referral_source: Optional[str] = None
    notes: Optional[str] = None

class Client(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    chaplain_id: str
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[str] = None
    emergency_contacts: List[EmergencyContact] = []
    medications: List[Medication] = []
    medical_conditions: List[str] = []
    allergies: List[str] = []
    primary_physician: Optional[str] = None
    previous_treatments: List[PreviousTreatment] = []
    current_other_counselors: Optional[str] = None
    spiritual_background: Optional[str] = None
    denomination: Optional[str] = None
    spiritual_practices: List[str] = []
    spiritual_concerns: Optional[str] = None
    presenting_concerns: Optional[str] = None
    goals_for_spiritual_care: Optional[str] = None
    how_they_heard_about_service: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClientProfileCreate(BaseModel):
    user_id: str
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[str] = None
    emergency_contacts: List[EmergencyContact] = []
    medications: List[Medication] = []
    medical_conditions: List[str] = []
    allergies: List[str] = []
    primary_physician: Optional[str] = None
    previous_treatments: List[PreviousTreatment] = []
    current_other_counselors: Optional[str] = None
    spiritual_background: Optional[str] = None
    denomination: Optional[str] = None
    spiritual_practices: List[str] = []
    spiritual_concerns: Optional[str] = None
    presenting_concerns: Optional[str] = None
    goals_for_spiritual_care: Optional[str] = None
    how_they_heard_about_service: Optional[str] = None

class ClientProfileUpdate(BaseModel):
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[str] = None
    emergency_contacts: Optional[List[EmergencyContact]] = None
    medications: Optional[List[Medication]] = None
    medical_conditions: Optional[List[str]] = None
    allergies: Optional[List[str]] = None
    primary_physician: Optional[str] = None
    previous_treatments: Optional[List[PreviousTreatment]] = None
    current_other_counselors: Optional[str] = None
    spiritual_background: Optional[str] = None
    denomination: Optional[str] = None
    spiritual_practices: Optional[List[str]] = None
    spiritual_concerns: Optional[str] = None
    presenting_concerns: Optional[str] = None
    goals_for_spiritual_care: Optional[str] = None
    how_they_heard_about_service: Optional[str] = None

class AppointmentRequest(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    chaplain_id: Optional[str] = None
    session_type: SessionType
    requested_date: datetime
    requested_time_start: datetime
    requested_time_end: datetime
    is_adolescent: bool = Field(default=False)
    description: Optional[str] = None
    urgency_level: int = Field(default=1, ge=1, le=5)
    preferred_location: Optional[str] = None
    status: AppointmentStatus = AppointmentStatus.REQUESTED
    calendar_event_id: Optional[str] = None
    intake_form_id: Optional[str] = None  # Link to completed intake form
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    chaplain_notes: Optional[str] = None
    declined_reason: Optional[str] = None

class AppointmentRequestCreate(BaseModel):
    session_type: SessionType
    requested_date: str
    requested_time: str
    is_adolescent: bool = Field(default=False)
    description: Optional[str] = None
    urgency_level: int = Field(default=1, ge=1, le=5)
    preferred_location: Optional[str] = None
    intake_form_id: Optional[str] = None  # Must be provided if intake form is required

class AppointmentUpdate(BaseModel):
    status: Optional[AppointmentStatus] = None
    chaplain_notes: Optional[str] = None
    declined_reason: Optional[str] = None
    calendar_event_id: Optional[str] = None

class AvailableTimeSlot(BaseModel):
    date: str
    time: str
    duration_minutes: int
    available: bool

class ChaplainAvailability(BaseModel):
    date: str
    available_slots: List[AvailableTimeSlot]

# Keep existing Session, PrayerRequest, Message models...
class Session(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    chaplain_id: str
    client_id: str
    session_date: datetime
    session_type: str
    status: str = "scheduled"
    notes: Optional[str] = None
    prayer_requests: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SessionCreate(BaseModel):
    client_id: str
    session_date: datetime
    session_type: str

class SessionUpdate(BaseModel):
    notes: Optional[str] = None
    prayer_requests: Optional[List[str]] = None
    status: Optional[str] = None

class PrayerRequest(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    chaplain_id: str
    request_text: str
    priority: str = "normal"
    status: str = "active"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Message(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sender_id: str
    recipient_id: str
    message_text: str
    is_read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Authentication routes (keeping existing routes)
@api_router.post("/auth/register", response_model=Token)
async def register_user(user_data: UserCreate):
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = hash_password(user_data.password)
    user_dict = user_data.dict()
    del user_dict["password"]
    user_dict["hashed_password"] = hashed_password
    
    user = User(**user_dict)
    await db.users.insert_one(user.dict())
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.id}, expires_delta=access_token_expires
    )
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user={"id": user.id, "email": user.email, "role": user.role, "first_name": user.first_name}
    )

@api_router.post("/auth/login", response_model=Token)
async def login_user(user_credentials: UserLogin):
    user = await db.users.find_one({"email": user_credentials.email})
    if not user or not verify_password(user_credentials.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["id"]}, expires_delta=access_token_expires
    )
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user={"id": user["id"], "email": user["email"], "role": user["role"], "first_name": user["first_name"]}
    )

@api_router.get("/users/me")
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return {"id": current_user.id, "email": current_user.email, "role": current_user.role, 
            "first_name": current_user.first_name, "last_name": current_user.last_name}

@api_router.get("/users", response_model=List[User])
async def get_users(current_user: User = Depends(get_current_user)):
    if current_user.role != "chaplain":
        raise HTTPException(status_code=403, detail="Only chaplains can view user list")
    
    users = await db.users.find({}, {"hashed_password": 0}).to_list(1000)
    return [User(**{**user, "hashed_password": "hidden"}) for user in users]

# Intake Form routes
@api_router.post("/intake-forms", response_model=dict)
async def create_intake_form(form_data: IntakeFormCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can create intake forms")
    
    form_dict = form_data.form_data.copy()
    form_dict.update({
        "client_id": current_user.id,
        "session_type": form_data.session_type.value,
        "status": IntakeFormStatus.IN_PROGRESS.value
    })
    
    if form_data.is_adolescent:
        intake_form = AdolescentIntakeForm(**form_dict)
        await db.adolescent_intake_forms.insert_one(intake_form.dict())
        collection_name = "adolescent_intake_forms"
    else:
        intake_form = AdultIntakeForm(**form_dict)
        await db.adult_intake_forms.insert_one(intake_form.dict())
        collection_name = "adult_intake_forms"
    
    return {"intake_form_id": intake_form.id, "form_type": collection_name}

@api_router.get("/intake-forms/{form_id}")
async def get_intake_form(form_id: str, current_user: User = Depends(get_current_user)):
    # Try both collections
    adult_form = await db.adult_intake_forms.find_one({"id": form_id})
    adolescent_form = await db.adolescent_intake_forms.find_one({"id": form_id})
    
    form = adult_form or adolescent_form
    if not form:
        raise HTTPException(status_code=404, detail="Intake form not found")
    
    # Check authorization
    if (current_user.role == "client" and form["client_id"] != current_user.id) or \
       (current_user.role == "chaplain"):
        # Chaplains can view all forms, clients can only view their own
        pass
    else:
        raise HTTPException(status_code=403, detail="Not authorized to view this intake form")
    
    form_type = "adult" if adult_form else "adolescent"
    return {"form": form, "form_type": form_type}

@api_router.put("/intake-forms/{form_id}")
async def update_intake_form(form_id: str, update_data: IntakeFormUpdate, current_user: User = Depends(get_current_user)):
    # Find the form in both collections
    adult_form = await db.adult_intake_forms.find_one({"id": form_id})
    adolescent_form = await db.adolescent_intake_forms.find_one({"id": form_id})
    
    if not adult_form and not adolescent_form:
        raise HTTPException(status_code=404, detail="Intake form not found")
    
    form = adult_form or adolescent_form
    collection = db.adult_intake_forms if adult_form else db.adolescent_intake_forms
    
    # Check authorization
    if current_user.role == "client" and form["client_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this intake form")
    
    update_dict = update_data.form_data.copy()
    update_dict["updated_at"] = datetime.now(timezone.utc)
    
    if update_data.status:
        update_dict["status"] = update_data.status.value
        if update_data.status == IntakeFormStatus.COMPLETED:
            update_dict["completed_at"] = datetime.now(timezone.utc)
    
    await collection.update_one({"id": form_id}, {"$set": update_dict})
    updated_form = await collection.find_one({"id": form_id})
    
    return {"form": updated_form}

@api_router.get("/intake-forms/client/{client_id}")
async def get_client_intake_forms(client_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "chaplain" and current_user.id != client_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    adult_forms = await db.adult_intake_forms.find({"client_id": client_id}).to_list(1000)
    adolescent_forms = await db.adolescent_intake_forms.find({"client_id": client_id}).to_list(1000)
    
    return {
        "adult_forms": adult_forms,
        "adolescent_forms": adolescent_forms
    }

@api_router.get("/intake-forms/session-questions/{session_type}")
async def get_session_specific_questions(session_type: SessionType):
    """Get session-specific questions for intake forms"""
    questions = {
        SessionType.RELATIONSHIP_FAMILY_MARRIAGE_COUNSELING: {
            "adult": [
                {"key": "marriage_duration", "question": "How long have you been married?", "type": "text"},
                {"key": "relationship_satisfaction", "question": "How would you rate your current relationship satisfaction?", "type": "scale", "scale": "1-10"},
                {"key": "main_relationship_issues", "question": "What are the main issues in your relationship?", "type": "textarea"},
                {"key": "communication_patterns", "question": "How would you describe your communication patterns?", "type": "textarea"},
                {"key": "previous_couples_counseling", "question": "Have you had couples counseling before?", "type": "yes_no"},
                {"key": "both_partners_willing", "question": "Is your partner willing to participate in counseling?", "type": "yes_no"},
            ],
            "adolescent": [
                {"key": "parents_relationship", "question": "How would you describe your parents' relationship?", "type": "textarea"},
                {"key": "family_conflict_affects_teen", "question": "How does family conflict affect you?", "type": "textarea"},
            ]
        },
        SessionType.INDIVIDUAL_GRIEF_LOSS: {
            "adult": [
                {"key": "loss_type", "question": "What type of loss are you experiencing?", "type": "select", "options": ["Death of loved one", "Divorce/separation", "Job loss", "Health loss", "Other"]},
                {"key": "when_loss_occurred", "question": "When did this loss occur?", "type": "text"},
                {"key": "relationship_to_deceased", "question": "What was your relationship to the person who died?", "type": "text"},
                {"key": "grief_symptoms", "question": "What grief symptoms are you experiencing?", "type": "textarea"},
                {"key": "support_during_grief", "question": "What support have you received during this time?", "type": "textarea"},
                {"key": "meaning_of_loss", "question": "How has this loss affected your faith or spiritual beliefs?", "type": "textarea"},
            ],
            "adolescent": [
                {"key": "what_was_lost", "question": "What or who did you lose?", "type": "text"},
                {"key": "how_loss_affects_school", "question": "How has this loss affected your school or daily activities?", "type": "textarea"},
                {"key": "who_helps_with_grief", "question": "Who helps you when you feel sad about your loss?", "type": "text"},
            ]
        },
        SessionType.WORK_BURNOUT: {
            "adult": [
                {"key": "job_title", "question": "What is your current job title?", "type": "text"},
                {"key": "work_environment", "question": "Describe your work environment and responsibilities", "type": "textarea"},
                {"key": "burnout_symptoms", "question": "What burnout symptoms are you experiencing?", "type": "textarea"},
                {"key": "work_life_balance", "question": "How would you rate your current work-life balance?", "type": "scale", "scale": "1-10"},
                {"key": "job_satisfaction", "question": "What aspects of your job do you find most challenging?", "type": "textarea"},
                {"key": "career_goals", "question": "What are your career goals and aspirations?", "type": "textarea"},
            ]
        }
        # Add more session types as needed
    }
    
    return questions.get(session_type, {"adult": [], "adolescent": []})

# Keep all existing routes (client profiles, appointments, etc.)
@api_router.post("/client-profiles", response_model=Client)
async def create_client_profile(profile_data: ClientProfileCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["chaplain", "client"]:
        raise HTTPException(status_code=403, detail="Only chaplains and clients can create profiles")
    
    if current_user.role == "client":
        profile_data.user_id = current_user.id
    
    profile_dict = profile_data.dict()
    if current_user.role == "chaplain":
        profile_dict["chaplain_id"] = current_user.id
    else:
        profile_dict["chaplain_id"] = ""
    
    client_profile = Client(**profile_dict)
    await db.client_profiles.insert_one(client_profile.dict())
    return client_profile

@api_router.get("/client-profiles", response_model=List[Client])
async def get_client_profiles(current_user: User = Depends(get_current_user)):
    if current_user.role == "chaplain":
        profiles = await db.client_profiles.find({"chaplain_id": current_user.id}).to_list(1000)
    else:
        profiles = await db.client_profiles.find({"user_id": current_user.id}).to_list(1000)
    return [Client(**profile) for profile in profiles]

@api_router.get("/client-profiles/{profile_id}", response_model=Client)
async def get_client_profile(profile_id: str, current_user: User = Depends(get_current_user)):
    profile = await db.client_profiles.find_one({"id": profile_id})
    if not profile:
        raise HTTPException(status_code=404, detail="Client profile not found")
    
    if current_user.role == "chaplain" and profile["chaplain_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this profile")
    elif current_user.role == "client" and profile["user_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this profile")
    
    return Client(**profile)

@api_router.put("/client-profiles/{profile_id}", response_model=Client)
async def update_client_profile(profile_id: str, update_data: ClientProfileUpdate, current_user: User = Depends(get_current_user)):
    profile = await db.client_profiles.find_one({"id": profile_id})
    if not profile:
        raise HTTPException(status_code=404, detail="Client profile not found")
    
    if current_user.role == "chaplain" and profile["chaplain_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this profile")
    elif current_user.role == "client" and profile["user_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this profile")
    
    update_dict = {k: v for k, v in update_data.dict().items() if v is not None}
    update_dict["updated_at"] = datetime.now(timezone.utc)
    
    await db.client_profiles.update_one({"id": profile_id}, {"$set": update_dict})
    updated_profile = await db.client_profiles.find_one({"id": profile_id})
    return Client(**updated_profile)

@api_router.get("/client-profiles/by-user/{user_id}", response_model=Client)
async def get_client_profile_by_user(user_id: str, current_user: User = Depends(get_current_user)):
    profile = await db.client_profiles.find_one({"user_id": user_id})
    if not profile:
        raise HTTPException(status_code=404, detail="Client profile not found")
    
    if current_user.role == "chaplain" and profile["chaplain_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this profile")
    elif current_user.role == "client" and profile["user_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this profile")
    
    return Client(**profile)

# Modified appointment routes to require intake forms
@api_router.post("/appointments", response_model=AppointmentRequest)
async def create_appointment_request(appointment_data: AppointmentRequestCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can request appointments")
    
    # Check if intake form is required and provided
    if not appointment_data.intake_form_id:
        raise HTTPException(status_code=400, detail="Intake form must be completed before scheduling appointment")
    
    # Verify intake form exists and belongs to user
    adult_form = await db.adult_intake_forms.find_one({"id": appointment_data.intake_form_id, "client_id": current_user.id})
    adolescent_form = await db.adolescent_intake_forms.find_one({"id": appointment_data.intake_form_id, "client_id": current_user.id})
    
    intake_form = adult_form or adolescent_form
    if not intake_form:
        raise HTTPException(status_code=400, detail="Invalid intake form")
    
    if intake_form["status"] != IntakeFormStatus.COMPLETED.value:
        raise HTTPException(status_code=400, detail="Intake form must be completed before scheduling")
    
    # Parse date and time
    try:
        requested_date = datetime.strptime(appointment_data.requested_date, "%Y-%m-%d").date()
        requested_time = datetime.strptime(appointment_data.requested_time, "%H:%M").time()
        requested_datetime = datetime.combine(requested_date, requested_time)
        requested_datetime = requested_datetime.replace(tzinfo=timezone.utc)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date or time format")
    
    duration_minutes = 30 if appointment_data.is_adolescent else 60
    end_datetime = requested_datetime + timedelta(minutes=duration_minutes)
    
    appointment_dict = appointment_data.dict()
    appointment_dict.update({
        "client_id": current_user.id,
        "requested_time_start": requested_datetime,
        "requested_time_end": end_datetime,
        "intake_form_id": appointment_data.intake_form_id
    })
    
    appointment = AppointmentRequest(**appointment_dict)
    await db.appointment_requests.insert_one(appointment.dict())
    return appointment

# Keep all other existing routes unchanged...
@api_router.get("/appointments", response_model=List[AppointmentRequest])
async def get_appointments(current_user: User = Depends(get_current_user)):
    if current_user.role == "chaplain":
        appointments = await db.appointment_requests.find().to_list(1000)
    else:
        appointments = await db.appointment_requests.find({"client_id": current_user.id}).to_list(1000)
    return [AppointmentRequest(**appointment) for appointment in appointments]

@api_router.get("/appointments/{appointment_id}", response_model=AppointmentRequest)
async def get_appointment(appointment_id: str, current_user: User = Depends(get_current_user)):
    appointment = await db.appointment_requests.find_one({"id": appointment_id})
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    if (current_user.role == "client" and appointment["client_id"] != current_user.id) or \
       (current_user.role == "chaplain" and appointment.get("chaplain_id") and appointment["chaplain_id"] != current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to view this appointment")
    
    return AppointmentRequest(**appointment)

@api_router.put("/appointments/{appointment_id}", response_model=AppointmentRequest)
async def update_appointment(appointment_id: str, update_data: AppointmentUpdate, current_user: User = Depends(get_current_user)):
    if current_user.role != "chaplain":
        raise HTTPException(status_code=403, detail="Only chaplains can update appointments")
    
    appointment = await db.appointment_requests.find_one({"id": appointment_id})
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    update_dict = {k: v for k, v in update_data.dict().items() if v is not None}
    update_dict["updated_at"] = datetime.now(timezone.utc)
    
    if update_data.status == AppointmentStatus.APPROVED:
        update_dict["chaplain_id"] = current_user.id
    
    await db.appointment_requests.update_one({"id": appointment_id}, {"$set": update_dict})
    updated_appointment = await db.appointment_requests.find_one({"id": appointment_id})
    return AppointmentRequest(**updated_appointment)

@api_router.get("/availability/{date}", response_model=ChaplainAvailability)
async def get_availability(date: str, current_user: User = Depends(get_current_user)):
    try:
        target_date = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    
    working_hours_start = 8
    working_hours_end = 17
    slot_duration = 30
    
    available_slots = []
    current_time = datetime.combine(target_date, datetime.min.time().replace(hour=working_hours_start))
    end_time = datetime.combine(target_date, datetime.min.time().replace(hour=working_hours_end))
    
    start_of_day = datetime.combine(target_date, datetime.min.time()).replace(tzinfo=timezone.utc)
    end_of_day = datetime.combine(target_date, datetime.max.time()).replace(tzinfo=timezone.utc)
    
    existing_appointments = await db.appointment_requests.find({
        "status": {"$in": ["approved", "requested"]},
        "requested_time_start": {"$gte": start_of_day, "$lte": end_of_day}
    }).to_list(1000)
    
    busy_times = set()
    for apt in existing_appointments:
        start = apt["requested_time_start"].replace(tzinfo=None)
        end = apt["requested_time_end"].replace(tzinfo=None)
        current_slot = start
        while current_slot < end:
            busy_times.add(current_slot.strftime("%H:%M"))
            current_slot += timedelta(minutes=slot_duration)
    
    while current_time < end_time:
        time_str = current_time.strftime("%H:%M")
        is_available = time_str not in busy_times
        
        available_slots.append(AvailableTimeSlot(
            date=date,
            time=time_str,
            duration_minutes=slot_duration,
            available=is_available
        ))
        
        current_time += timedelta(minutes=slot_duration)
    
    return ChaplainAvailability(date=date, available_slots=available_slots)

# Keep remaining routes (sessions, prayer requests, messages, dashboard stats)
@api_router.post("/sessions", response_model=Session)
async def create_session(session_data: SessionCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "chaplain":
        raise HTTPException(status_code=403, detail="Only chaplains can create sessions")
    
    session_dict = session_data.dict()
    session_dict["chaplain_id"] = current_user.id
    session = Session(**session_dict)
    await db.sessions.insert_one(session.dict())
    return session

@api_router.get("/sessions", response_model=List[Session])
async def get_sessions(current_user: User = Depends(get_current_user)):
    if current_user.role == "chaplain":
        sessions = await db.sessions.find({"chaplain_id": current_user.id}).to_list(1000)
    else:
        sessions = await db.sessions.find({"client_id": current_user.id}).to_list(1000)
    return [Session(**session) for session in sessions]

@api_router.put("/sessions/{session_id}", response_model=Session)
async def update_session(session_id: str, update_data: SessionUpdate, current_user: User = Depends(get_current_user)):
    session = await db.sessions.find_one({"id": session_id})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    if current_user.role != "chaplain" or session["chaplain_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_dict = {k: v for k, v in update_data.dict().items() if v is not None}
    update_dict["updated_at"] = datetime.now(timezone.utc)
    
    await db.sessions.update_one({"id": session_id}, {"$set": update_dict})
    updated_session = await db.sessions.find_one({"id": session_id})
    return Session(**updated_session)

@api_router.post("/prayer-requests", response_model=PrayerRequest)
async def create_prayer_request(request_data: dict, current_user: User = Depends(get_current_user)):
    request_data["client_id"] = current_user.id if current_user.role == "client" else request_data.get("client_id")
    request_data["chaplain_id"] = current_user.id if current_user.role == "chaplain" else request_data.get("chaplain_id")
    
    prayer_request = PrayerRequest(**request_data)
    await db.prayer_requests.insert_one(prayer_request.dict())
    return prayer_request

@api_router.get("/prayer-requests", response_model=List[PrayerRequest])
async def get_prayer_requests(current_user: User = Depends(get_current_user)):
    if current_user.role == "chaplain":
        requests = await db.prayer_requests.find({"chaplain_id": current_user.id}).to_list(1000)
    else:
        requests = await db.prayer_requests.find({"client_id": current_user.id}).to_list(1000)
    return [PrayerRequest(**request) for request in requests]

@api_router.post("/messages", response_model=Message)
async def send_message(message_data: dict, current_user: User = Depends(get_current_user)):
    message_data["sender_id"] = current_user.id
    message = Message(**message_data)
    await db.messages.insert_one(message.dict())
    return message

@api_router.get("/messages/{user_id}", response_model=List[Message])
async def get_messages(user_id: str, current_user: User = Depends(get_current_user)):
    messages = await db.messages.find({
        "$or": [
            {"sender_id": current_user.id, "recipient_id": user_id},
            {"sender_id": user_id, "recipient_id": current_user.id}
        ]
    }).sort("created_at", 1).to_list(1000)
    return [Message(**message) for message in messages]

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    if current_user.role == "chaplain":
        total_clients = await db.client_profiles.count_documents({"chaplain_id": current_user.id})
        upcoming_sessions = await db.sessions.count_documents({
            "chaplain_id": current_user.id,
            "session_date": {"$gte": datetime.now(timezone.utc)},
            "status": "scheduled"
        })
        active_prayer_requests = await db.prayer_requests.count_documents({
            "chaplain_id": current_user.id,
            "status": "active"
        })
        pending_appointments = await db.appointment_requests.count_documents({
            "status": "requested"
        })
        return {
            "total_clients": total_clients,
            "upcoming_sessions": upcoming_sessions,
            "active_prayer_requests": active_prayer_requests,
            "pending_appointments": pending_appointments
        }
    else:
        upcoming_sessions = await db.sessions.count_documents({
            "client_id": current_user.id,
            "session_date": {"$gte": datetime.now(timezone.utc)},
            "status": "scheduled"
        })
        prayer_requests = await db.prayer_requests.count_documents({
            "client_id": current_user.id,
            "status": "active"
        })
        pending_appointments = await db.appointment_requests.count_documents({
            "client_id": current_user.id,
            "status": "requested"
        })
        return {
            "upcoming_sessions": upcoming_sessions,
            "active_prayer_requests": prayer_requests,
            "pending_appointments": pending_appointments
        }

@api_router.get("/")
async def root():
    return {"message": "Chaplain EMR API with Intake Forms"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()