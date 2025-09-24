from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import bcrypt
from enum import Enum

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

# Models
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

class Medication(BaseModel):
    name: str
    dosage: str
    frequency: str
    prescribing_doctor: Optional[str] = None
    notes: Optional[str] = None

class EmergencyContact(BaseModel):
    name: str
    relationship: str
    phone: str
    email: Optional[str] = None

class PreviousTreatment(BaseModel):
    facility_or_provider: str
    treatment_type: str  # "individual counseling", "group therapy", "psychiatric", "spiritual direction", etc.
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    duration_months: Optional[int] = None
    outcome: str  # "improved", "stable", "needs continued care", "completed successfully", etc.
    referral_source: Optional[str] = None
    notes: Optional[str] = None

class Client(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str  # Link to User
    chaplain_id: str  # Assigned chaplain
    
    # Basic Contact Info
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[str] = None
    
    # Emergency Contacts
    emergency_contacts: List[EmergencyContact] = []
    
    # Medical Information
    medications: List[Medication] = []
    medical_conditions: List[str] = []  # Chronic conditions affecting spiritual care
    allergies: List[str] = []
    primary_physician: Optional[str] = None
    
    # Previous Treatment History
    previous_treatments: List[PreviousTreatment] = []
    current_other_counselors: Optional[str] = None
    
    # Spiritual Care Information
    spiritual_background: Optional[str] = None
    denomination: Optional[str] = None
    spiritual_practices: List[str] = []
    spiritual_concerns: Optional[str] = None
    
    # Intake Information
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
    urgency_level: int = Field(default=1, ge=1, le=5)  # 1 = not urgent, 5 = very urgent
    preferred_location: Optional[str] = None
    status: AppointmentStatus = AppointmentStatus.REQUESTED
    calendar_event_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    chaplain_notes: Optional[str] = None
    declined_reason: Optional[str] = None

class AppointmentRequestCreate(BaseModel):
    session_type: SessionType
    requested_date: str  # YYYY-MM-DD format
    requested_time: str  # HH:MM format (24h)
    is_adolescent: bool = Field(default=False)
    description: Optional[str] = None
    urgency_level: int = Field(default=1, ge=1, le=5)
    preferred_location: Optional[str] = None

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

class Session(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    chaplain_id: str
    client_id: str
    session_date: datetime
    session_type: str  # "counseling", "crisis", "spiritual_direction", "sacramental"
    status: str = "scheduled"  # "scheduled", "completed", "cancelled"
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
    priority: str = "normal"  # "low", "normal", "high", "urgent"
    status: str = "active"  # "active", "answered", "ongoing"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Message(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sender_id: str
    recipient_id: str
    message_text: str
    is_read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Authentication routes
@api_router.post("/auth/register", response_model=Token)
async def register_user(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    hashed_password = hash_password(user_data.password)
    user_dict = user_data.dict()
    del user_dict["password"]
    user_dict["hashed_password"] = hashed_password
    
    user = User(**user_dict)
    await db.users.insert_one(user.dict())
    
    # Create access token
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

# User routes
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

# Client profile routes
@api_router.post("/client-profiles", response_model=Client)
async def create_client_profile(profile_data: ClientProfileCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["chaplain", "client"]:
        raise HTTPException(status_code=403, detail="Only chaplains and clients can create profiles")
    
    # If chaplain is creating, use provided user_id; if client is creating, use their own id
    if current_user.role == "client":
        profile_data.user_id = current_user.id
    
    profile_dict = profile_data.dict()
    if current_user.role == "chaplain":
        profile_dict["chaplain_id"] = current_user.id
    else:
        # For client creating their own profile, we need to find their assigned chaplain
        # For now, we'll set it to None and let chaplain claim them later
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
    
    # Check authorization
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
    
    # Check authorization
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
    
    # Check authorization
    if current_user.role == "chaplain" and profile["chaplain_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this profile")
    elif current_user.role == "client" and profile["user_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this profile")
    
    return Client(**profile)

# Appointment routes
@api_router.post("/appointments", response_model=AppointmentRequest)
async def create_appointment_request(appointment_data: AppointmentRequestCreate, current_user: User = Depends(get_current_user)):
    if current_user.role != "client":
        raise HTTPException(status_code=403, detail="Only clients can request appointments")
    
    # Parse date and time
    try:
        requested_date = datetime.strptime(appointment_data.requested_date, "%Y-%m-%d").date()
        requested_time = datetime.strptime(appointment_data.requested_time, "%H:%M").time()
        requested_datetime = datetime.combine(requested_date, requested_time)
        requested_datetime = requested_datetime.replace(tzinfo=timezone.utc)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date or time format")
    
    # Calculate end time based on adolescent status
    duration_minutes = 30 if appointment_data.is_adolescent else 60
    end_datetime = requested_datetime + timedelta(minutes=duration_minutes)
    
    # Create appointment request
    appointment_dict = appointment_data.dict()
    appointment_dict.update({
        "client_id": current_user.id,
        "requested_time_start": requested_datetime,
        "requested_time_end": end_datetime
    })
    
    appointment = AppointmentRequest(**appointment_dict)
    await db.appointment_requests.insert_one(appointment.dict())
    return appointment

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
    
    # Check authorization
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
    
    # If approving appointment, assign chaplain
    if update_data.status == AppointmentStatus.APPROVED:
        update_dict["chaplain_id"] = current_user.id
        # TODO: Create Google Calendar event here
    
    await db.appointment_requests.update_one({"id": appointment_id}, {"$set": update_dict})
    updated_appointment = await db.appointment_requests.find_one({"id": appointment_id})
    return AppointmentRequest(**updated_appointment)

# Availability routes
@api_router.get("/availability/{date}", response_model=ChaplainAvailability)
async def get_availability(date: str, current_user: User = Depends(get_current_user)):
    """Get chaplain availability for a specific date"""
    try:
        target_date = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    
    # For now, return mock availability data
    # In a real implementation, this would check the chaplain's Google Calendar
    working_hours_start = 8  # 8 AM
    working_hours_end = 17   # 5 PM
    slot_duration = 30       # 30 minute slots
    
    available_slots = []
    current_time = datetime.combine(target_date, datetime.min.time().replace(hour=working_hours_start))
    end_time = datetime.combine(target_date, datetime.min.time().replace(hour=working_hours_end))
    
    # Check existing appointments for this date
    start_of_day = datetime.combine(target_date, datetime.min.time()).replace(tzinfo=timezone.utc)
    end_of_day = datetime.combine(target_date, datetime.max.time()).replace(tzinfo=timezone.utc)
    
    existing_appointments = await db.appointment_requests.find({
        "status": {"$in": ["approved", "requested"]},
        "requested_time_start": {"$gte": start_of_day, "$lte": end_of_day}
    }).to_list(1000)
    
    # Convert to set of busy times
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
    
    return ChaplainAvailability(
        date=date,
        available_slots=available_slots
    )

# Session routes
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

# Prayer request routes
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

# Message routes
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

# Dashboard data routes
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

# Test route
@api_router.get("/")
async def root():
    return {"message": "Chaplain EMR API with Appointment Scheduling"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()