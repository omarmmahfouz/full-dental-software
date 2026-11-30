#!/bin/sh
# A fresh sample copy for recording (run from the project folder, with the server stopped):
# the sample data, a strong password for every login (no "easy password" banner), hints off.
set -e
. tools/demo_videos/env.sh
mkdir -p "$VIDEO_WORK"
rm -f "$SQLITE_PATH" "$SQLITE_PATH-wal" "$SQLITE_PATH-shm"
PY=${PYTHON:-.venv/bin/python}
$PY manage.py migrate -v0
$PY manage.py load_demo_data --password demo12345 > /dev/null
$PY manage.py shell -v0 -c "
from django.contrib.auth import get_user_model
for u in get_user_model().objects.all():
    u.set_password('${VIDEO_PASSWORD:-Tablet#Cia2026}'); u.save()
from apps.core.models import UserProfile
UserProfile.objects.update(weak_password=False, show_hints=False, must_change_password=False)
from django.utils import timezone; print('The clinic clock in the videos:', timezone.localtime().strftime('%H:%M'))
"
