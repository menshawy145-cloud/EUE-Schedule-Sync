import math
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.user import UserSearchResponse, LocationUpdateRequest, LocationUpdateResponse
from app.crud.crud_user import get_by_student_id

router = APIRouter(prefix="/users", tags=["Users"])

def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0  # Earth's radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

# EUE Campus Coordinates (Gate 1 & New Capital Campus bounds)
EUE_GATE_1_LAT = 30.040241
EUE_GATE_1_LON = 31.707228
EUE_CAMPUS_LAT = 30.025000
EUE_CAMPUS_LON = 31.695000

@router.get("/search", response_model=UserSearchResponse)
def search_by_student_id(student_id: str = Query(...), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    target = get_by_student_id(db, student_id=student_id)
    if not target:
        raise HTTPException(status_code=404, detail=f"No student found with ID '{student_id}'")
    return target

@router.put("/location", response_model=LocationUpdateResponse)
def update_user_location(
    req: LocationUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update campus location detection state (Privacy-First):
    - If share_location is False (user closed location): sets share_location = False, is_at_campus = None.
    - If share_location is True and coordinates provided: checks Haversine distance (1.5 km radius)
      to EUE New Capital campus. Never stores raw GPS coordinates in database.
    """
    if not req.share_location:
        current_user.share_location = False
        current_user.is_at_campus = None
        current_user.location_updated_at = None
        db.commit()
        db.refresh(current_user)
        return LocationUpdateResponse(
            status="Location sharing turned off",
            share_location=False,
            is_at_campus=None,
            location_updated_at=None
        )

    if req.latitude is not None and req.longitude is not None:
        # Validate coordinates are valid numbers
        if not (-90 <= req.latitude <= 90 and -180 <= req.longitude <= 180):
            raise HTTPException(status_code=400, detail="Invalid GPS coordinates provided")

        dist1 = haversine_distance_km(req.latitude, req.longitude, EUE_GATE_1_LAT, EUE_GATE_1_LON)
        dist2 = haversine_distance_km(req.latitude, req.longitude, EUE_CAMPUS_LAT, EUE_CAMPUS_LON)
        min_distance = min(dist1, dist2)

        is_at_campus = (min_distance <= 1.5)
        current_user.share_location = True
        current_user.is_at_campus = is_at_campus
        current_user.location_updated_at = datetime.utcnow()
        db.commit()
        db.refresh(current_user)

        return LocationUpdateResponse(
            status="Location updated",
            share_location=True,
            is_at_campus=is_at_campus,
            location_updated_at=current_user.location_updated_at
        )

    # If share_location is True but no coordinates provided, keep existing campus state if recent
    current_user.share_location = True
    db.commit()
    db.refresh(current_user)
    return LocationUpdateResponse(
        status="Location sharing enabled",
        share_location=True,
        is_at_campus=current_user.is_at_campus,
        location_updated_at=current_user.location_updated_at
    )
