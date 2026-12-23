from datetime import datetime, timedelta, timezone

ACTIVE = ("pending", "booked", "confirmed")
TRANSITIONS = {
    "pending": {"confirmed", "cancelled"},
    "booked": {"confirmed", "cancelled"},
    "confirmed": {"completed", "cancelled"},
}


def slots(hours, day, now):
    """Weekly UTC hours, with half-hour starts on a shared grid."""
    key = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")[day.weekday()]
    try:
        opening, closing = hours[key]
        start, end = [datetime.strptime(value, "%H:%M").time() for value in (opening, closing)]
    except (KeyError, TypeError, ValueError):
        return []
    midnight = datetime.combine(day, datetime.min.time(), timezone.utc)
    step = timedelta(minutes=30)
    return [time for i in range(48) if (time := midnight + i * step) > now
            and start <= time.time() and time + step <= datetime.combine(day, end, timezone.utc)]
