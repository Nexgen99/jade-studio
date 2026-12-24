"""Account-scoped member dashboard. Original list indexes remain stable."""
import json
import datetime as dt
import sqlite3
from ad_media import media, sync_images
from task_rules import apply as apply_task_rules, MARK
from django.db import connection, transaction
from django.http import JsonResponse

LEGACY = 9
CURRENT = 15


def read_workspace(owner, expanded):
    with connection.cursor() as cursor:
        cursor.execute("SELECT items,revision FROM workspace WHERE owner=%s", [owner])
        row = cursor.fetchone()
    items, revision = (json.loads(row[0]), row[1]) if row else ([], 0)
    count = CURRENT if expanded else LEGACY
    return dict(lists=[items[i] if i < len(items) else [] for i in range(count)],
                revision=revision)


def valid_lists(items):
    if not isinstance(items, list) or len(items) not in (LEGACY, CURRENT):
        return False
    for index, group in enumerate(items):
        if not isinstance(group, list):
            return False
        ad_days = set()
        for row in group:
            if not isinstance(row, list) or not row:
                return False
            if any(not isinstance(value, str) or len(value) > 2048 for value in row):
                return False
            if index >= LEGACY and len(row) < [6, 4, 5, 8, 5, 3][index - LEGACY]:
                return False
            if index == 10 and not row[1].lower().startswith(('https://', 'http://')):
                return False
            if index == 9 and len(row) > 6 and row[6].startswith('ad-day:'):
                day = row[6][7:]
                if len(day) != 1 or day not in '0123456' or day in ad_days:
                    return False
                ad_days.add(day)
    return True


def save_workspace(owner, data):
    if 'adMedia' in data:
        return media(owner, data)
    items = data.get('lists')
    revision = data.get('revision')
    if type(revision) is not int or revision < 0 or not valid_lists(items):
        return JsonResponse({'error': 12}, status=400)
    with transaction.atomic(), connection.cursor() as cursor:
        cursor.execute("INSERT OR IGNORE INTO workspace VALUES (%s,%s,0)", [owner, '[]'])
        # Older sessions can still write their nine lists without erasing the new ones.
        if len(items) == LEGACY:
            cursor.execute("SELECT items FROM workspace WHERE owner=%s", [owner])
            items = items + json.loads(cursor.fetchone()[0])[LEGACY:]
        task_result = {}
        if any(len(r)>2 and not r[0] and r[2]==MARK for r in items[8]):
            original_tasks = items[8]
            items[8] = [row[:] for row in original_tasks]
            try:
                apply_task_rules(items, connection.connection, owner, dt.datetime.now(dt.timezone.utc))
            except (ValueError, TypeError, IndexError, AttributeError, KeyError, OverflowError, sqlite3.Error):
                items[8] = original_tasks
                task_result['ruleError'] = True
            task_result['tasks'] = items[8]
        cursor.execute("UPDATE workspace SET items=%s,revision=revision+1 "
                       "WHERE owner=%s AND revision=%s",
                       [json.dumps(items, ensure_ascii=False), owner, revision])
        if not cursor.rowcount:
            return JsonResponse({'error': 12}, status=409)
        if len(items)>9 and not sync_images(cursor, owner, items[9]):
            transaction.set_rollback(True)
            return JsonResponse({'error': 12}, status=400)
    return JsonResponse({'revision': revision + 1, **task_result})
