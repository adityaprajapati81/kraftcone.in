"""
API for the admin's notifications.

    GET   /api/notifications/            → all notifications, newest first
    POST  /api/notifications/            → add one { message, link }
    POST  /api/notifications/read-all/   → mark every notification as read

Because they are saved in the database, a notification added from the client's
phone (e.g. "ABC Cafe approved the plan") reaches the admin's computer.
"""

from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from config.helpers import error, read_json, send

from .models import Notification


@csrf_exempt
@require_http_methods(["GET", "POST"])
def notification_list(request):
    if request.method == "GET":
        return send([n.to_dict() for n in Notification.objects.all()])

    data = read_json(request)
    message = str(data.get("message", "")).strip()
    if message == "":
        return error("Message is required")
    notification = Notification.objects.create(message=message, link=str(data.get("link", "")))
    return send(notification.to_dict(), 201)


@csrf_exempt
@require_http_methods(["POST"])
def mark_all_read(request):
    Notification.objects.filter(read=False).update(read=True)
    return send({"done": True})
