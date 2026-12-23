"""Directory for the private Django service. Do not serve as a static asset."""
import json

from django.contrib.auth.models import User
from django.db.models import Count, Q
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect

OWNER = "Propriétaire du site"
SIZE = 20


def can_administer(user):
    return bool(user.is_authenticated and user.is_active and
                (user.is_staff or user.is_superuser))


@never_cache
@csrf_protect
def directory(request):
    if not can_administer(request.user):
        return JsonResponse({}, status=403)
    # Keep names and email searches out of URLs and access logs.
    if request.method != "POST" or request.content_type != "application/json":
        return JsonResponse({}, status=400)
    try:
        data = json.loads(request.body)
        if not isinstance(data, dict):
            raise ValueError()
        term = data.get("term", "")
        page = data.get("page", 1)
        kind = data.get("kind", "all")
        if (not isinstance(term, str) or len(term) > 150 or
                type(page) is not int or not 1 <= page <= 1000000 or
                kind not in ("all", "active", "inactive", "admins", "members", "owners")):
            raise ValueError()
    except (ValueError, UnicodeError):
        return JsonResponse({}, status=400)

    users = User.objects.all()
    admin = Q(is_staff=True) | Q(is_superuser=True)
    stats = users.aggregate(total=Count("pk"), active=Count("pk", filter=Q(is_active=True)),
                            admins=Count("pk", filter=admin & Q(is_active=True)))
    stats["inactive"] = stats["total"] - stats["active"]
    filters = {"all": Q(), "active": Q(is_active=True), "inactive": Q(is_active=False),
               "admins": admin & Q(is_active=True), "members": ~admin,
               "owners": Q(groups__name=OWNER)}
    users = users.filter(filters[kind])
    if term.strip():
        users = users.filter(Q(first_name__icontains=term.strip()) |
                             Q(email__icontains=term.strip()))
    count = users.count()
    page = min(page, max(1, (count + SIZE - 1) // SIZE))
    offset = (page - 1) * SIZE
    rows = users.order_by("-date_joined", "-pk").only(
        "first_name", "email", "date_joined", "last_login", "is_active",
        "is_staff", "is_superuser").prefetch_related("groups")[offset:offset + SIZE]
    results = []
    for user in rows:
        owner = any(group.name == OWNER for group in user.groups.all())
        role = "owner" if owner else "admin" if user.is_staff or user.is_superuser else "member"
        results.append(dict(first=user.first_name, email=user.email, active=user.is_active,
                            role=role, joined=user.date_joined, login=user.last_login))
    return JsonResponse(dict(stats=stats, results=results, count=count, page=page, size=SIZE))

