# Source this before running manage.py for the video copy:  . tools/demo_videos/env.sh
# VIDEO_WORK: the throw-away folder (database, uploads, frames, videos), outside the project.
# VIDEO_TZ: a time zone where it is now about 10-11 in the morning (the clinic's clock in the videos).
VIDEO_HERE=$(cd "$(dirname "${BASH_SOURCE:-$0}")" 2>/dev/null && pwd)
[ -f "$VIDEO_HERE/videosettings.py" ] || VIDEO_HERE=$(pwd)/tools/demo_videos
export VIDEO_WORK=${VIDEO_WORK:-/tmp/cia-video} VIDEO_TZ=${VIDEO_TZ:-Asia/Karachi}
export SQLITE_PATH=$VIDEO_WORK/demo.sqlite3 MEDIA_ROOT=$VIDEO_WORK/uploads BACKUP_DIR=$VIDEO_WORK/backups DJANGO_DEBUG=1
export PYTHONPATH=$VIDEO_HERE DJANGO_SETTINGS_MODULE=videosettings
