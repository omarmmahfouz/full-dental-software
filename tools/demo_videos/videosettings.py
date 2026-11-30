"""Settings for recording the demo videos (tools/demo_videos): the clinic's clock is moved to another time zone
so that "now" falls in working hours while recording, whatever the hour. Only for a throw-away sample copy."""
import os

from config import settings as _base

globals().update({name: value for name, value in vars(_base).items() if name.isupper()})
TIME_ZONE = os.environ.get("VIDEO_TZ", "Asia/Karachi")
