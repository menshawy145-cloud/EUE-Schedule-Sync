from datetime import datetime, timedelta, timezone
from typing import Optional
from sqlalchemy.orm import Session
from app.models.user import User
from app.crud.crud_schedule import get_user_schedules
from app.crud.crud_friendship import get_accepted_friends
from app.schemas.dashboard import DashboardResponse, CurrentCourseStatus, FreeFriendItem
from app.schemas.schedule import ScheduleResponse

def _get_cairo_now() -> datetime:
    """Return the current datetime localized to Africa/Cairo (UTC+2 / EET)."""
    try:
        from zoneinfo import ZoneInfo
        return datetime.now(ZoneInfo("Africa/Cairo"))
    except Exception:
        # Fallback for systems without tzdata: Cairo is UTC+2
        cairo_tz = timezone(timedelta(hours=2))
        return datetime.now(cairo_tz)

def _time_str_to_seconds(t_str: str) -> int:
    parts = t_str.split(":")
    return int(parts[0]) * 3600 + int(parts[1]) * 60 + (int(parts[2]) if len(parts) > 2 else 0)

def _format_time_12h(time_str: str) -> str:
    if not time_str:
        return ""
    try:
        parts = time_str.split(":")
        h = int(parts[0])
        m = int(parts[1]) if len(parts) > 1 else 0
        ampm = "PM" if h >= 12 else "AM"
        h12 = h % 12
        if h12 == 0:
            h12 = 12
        return f"{h12}:{m:02d} {ampm}"
    except Exception:
        return time_str[:5]

def calculate_dashboard(
    db: Session,
    user_id: str,
    now: Optional[datetime] = None,
    day_offset: int = 0,
    target_time: Optional[str] = None
) -> DashboardResponse:
    # Always default to Cairo local time (Africa/Cairo)
    target_dt = now or _get_cairo_now()
    if day_offset:
        target_dt = target_dt + timedelta(days=day_offset)

    if target_time:
        try:
            parts = target_time.strip().split(":")
            h = int(parts[0])
            m = int(parts[1]) if len(parts) > 1 else 0
            target_dt = target_dt.replace(hour=h, minute=m, second=0, microsecond=0)
        except Exception:
            pass

    day_name = target_dt.strftime("%A")
    current_time_str = target_dt.strftime("%H:%M:%S")
    now_secs = _time_str_to_seconds(current_time_str)

    today_schedules = get_user_schedules(db, user_id, day_of_week=day_name, include_cancelled=True)
    active_my_schedules = [s for s in today_schedules if not s.is_cancelled]
    user_schedule_resps = [ScheduleResponse.from_orm(s) for s in today_schedules]

    current_course = None
    next_course = None

    for s in active_my_schedules:
        start_secs = _time_str_to_seconds(s.start_time)
        end_secs = _time_str_to_seconds(s.end_time)
        if start_secs <= now_secs <= end_secs:
            current_course = ScheduleResponse.from_orm(s)
        elif start_secs > now_secs and (next_course is None or start_secs < _time_str_to_seconds(next_course.start_time)):
            next_course = ScheduleResponse.from_orm(s)

    my_first_start_secs = min((_time_str_to_seconds(s.start_time) for s in active_my_schedules), default=None)
    my_last_end_secs = max((_time_str_to_seconds(s.end_time) for s in active_my_schedules), default=None)

    if not active_my_schedules:
        my_on_campus = False
    elif my_first_start_secs is not None and now_secs < my_first_start_secs:
        my_on_campus = False
    elif my_last_end_secs is not None and now_secs > my_last_end_secs:
        my_on_campus = False
    else:
        my_on_campus = True

    curr_user = db.query(User).filter(User.id == user_id).first()
    my_share_location = False
    my_at_campus_gps = None
    if curr_user:
        my_share_location = bool(getattr(curr_user, "share_location", False))
        if my_share_location and getattr(curr_user, "location_updated_at", None):
            if (datetime.utcnow() - curr_user.location_updated_at).total_seconds() <= 3 * 3600:
                my_at_campus_gps = getattr(curr_user, "is_at_campus", None)

    my_status = CurrentCourseStatus(
        in_class=(current_course is not None),
        on_campus_today=my_on_campus,
        current_course=current_course,
        next_course=next_course,
        share_location=my_share_location,
        at_campus_gps=my_at_campus_gps,
    )

    friends = get_accepted_friends(db, user_id)
    free_friends_list = []

    for friend in friends:
        friend_courses = get_user_schedules(db, friend.id, day_of_week=day_name, include_cancelled=False)
        f_current = None
        f_next = None

        if len(friend_courses) == 0:
            # Friend has NO classes on this date -> Not coming to campus!
            on_campus = False
            is_free = False
            status_text = "🏠 Not coming to campus today (No classes scheduled)"
        else:
            first_start_secs = min(_time_str_to_seconds(s.start_time) for s in friend_courses)
            last_end_secs = max(_time_str_to_seconds(s.end_time) for s in friend_courses)

            for s in friend_courses:
                start_secs = _time_str_to_seconds(s.start_time)
                end_secs = _time_str_to_seconds(s.end_time)
                if start_secs <= now_secs <= end_secs:
                    f_current = ScheduleResponse.from_orm(s)
                elif start_secs > now_secs and (f_next is None or start_secs < _time_str_to_seconds(f_next.start_time)):
                    f_next = ScheduleResponse.from_orm(s)

            if now_secs < first_start_secs:
                # Friend has not arrived on campus yet
                on_campus = False
                is_free = False
                first_course = min(friend_courses, key=lambda s: _time_str_to_seconds(s.start_time))
                status_text = f"🏠 Not on campus yet (First class at {_format_time_12h(first_course.start_time)})"
            elif now_secs > last_end_secs:
                # Friend finished all classes for today and likely left campus
                on_campus = False
                is_free = False
                last_course = max(friend_courses, key=lambda s: _time_str_to_seconds(s.end_time))
                status_text = f"🏠 Finished classes at {_format_time_12h(last_course.end_time)} (Likely left campus)"
            else:
                # Strictly on campus between first_start_secs and last_end_secs
                on_campus = True
                if f_current:
                    is_free = False
                    status_text = f"🔴 In class: {f_current.course_code} until {_format_time_12h(f_current.end_time)}"
                    if f_current.room_number:
                        status_text += f" ({f_current.room_number})"
                else:
                    is_free = True
                    if f_next:
                        status_text = f"🟢 Free on campus • Next class at {_format_time_12h(f_next.start_time)} ({f_next.course_code})"
                    else:
                        status_text = "🟢 Free on campus"

        # Check location verification (within last 3 hours)
        at_campus_gps = None
        if getattr(friend, "share_location", False) and getattr(friend, "location_updated_at", None):
            if (datetime.utcnow() - friend.location_updated_at).total_seconds() <= 3 * 3600:
                at_campus_gps = getattr(friend, "is_at_campus", None)

        free_friends_list.append(FreeFriendItem(
            friend_id=friend.id,
            student_id=friend.student_id,
            full_name=friend.full_name,
            is_free=is_free,
            on_campus_today=on_campus,
            status_text=status_text,
            current_course=f_current,
            next_course=f_next,
            at_campus_gps=at_campus_gps,
        ))

    # Sort order:
    # 0: Free on campus right now
    # 1: In class on campus right now
    # 2: Not on campus yet (arriving later today)
    # 3: Finished classes today (left campus)
    # 4: Day off (no classes today)
    def sort_key(item: FreeFriendItem):
        if item.on_campus_today and item.is_free:
            rank = 0
        elif item.on_campus_today and not item.is_free:
            rank = 1
        elif not item.on_campus_today and item.next_course:
            rank = 2
        elif not item.on_campus_today and "Finished" in item.status_text:
            rank = 3
        else:
            rank = 4
        return (rank, item.full_name)

    free_friends_list.sort(key=sort_key)

    return DashboardResponse(
        today_day=day_name,
        current_time=current_time_str,
        my_schedule_today=user_schedule_resps,
        my_status=my_status,
        free_friends=free_friends_list,
    )
