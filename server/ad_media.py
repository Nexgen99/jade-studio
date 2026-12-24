"""Private WebP assets for account-scoped weekly ads."""
import base64
import binascii
import secrets
import time

from django.db import connection, transaction
from django.http import JsonResponse


def schema(cursor):
    cursor.execute("""CREATE TABLE IF NOT EXISTS jade_ad_media (
        owner INTEGER NOT NULL REFERENCES workspace(owner) ON DELETE CASCADE,
        token TEXT NOT NULL, content BLOB NOT NULL, created INTEGER NOT NULL,
        PRIMARY KEY(owner,token))""")


def media(owner, data):
    token = data.get('token')
    if data.get('adMedia') == 'read':
        if not isinstance(token, str) or len(token) != 32:
            return JsonResponse({}, status=400)
        with connection.cursor() as cursor:
            schema(cursor)
            cursor.execute("SELECT content FROM jade_ad_media WHERE owner=%s AND token=%s", [owner, token])
            row = cursor.fetchone()
        if not row:
            return JsonResponse({}, status=404)
        return JsonResponse({'image': base64.b64encode(row[0]).decode('ascii')})
    encoded = data.get('image')
    if data.get('adMedia') != 'upload' or not isinstance(encoded, str) or len(encoded) > 224000:
        return JsonResponse({}, status=400)
    try:
        image = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error):
        return JsonResponse({}, status=400)
    if (len(image) < 30 or image[:4] != b'RIFF' or image[8:16] != b'WEBPVP8 '
            or int.from_bytes(image[4:8], 'little') != len(image)-8
            or image[23:26] != b'\x9d\x01\x2a'
            or not all(0 < int.from_bytes(image[i:i+2], 'little') <= 1440 for i in (26,28))):
        return JsonResponse({}, status=400)
    token = secrets.token_hex(16)
    with transaction.atomic(), connection.cursor() as cursor:
        cursor.execute("INSERT OR IGNORE INTO workspace VALUES (%s,%s,0)", [owner, '[]'])
        schema(cursor)
        cursor.execute("DELETE FROM jade_ad_media WHERE owner=%s AND created>0 AND created<%s",
                       [owner, int(time.time())-86400])
        cursor.execute("SELECT count(*) FROM jade_ad_media WHERE owner=%s", [owner])
        if cursor.fetchone()[0] >= 200:
            return JsonResponse({}, status=413)
        cursor.execute("INSERT INTO jade_ad_media VALUES (%s,%s,%s,%s)", [owner, token, image, int(time.time())])
    return JsonResponse({'token': token})


def sync_images(cursor, owner, ads):
    tokens = {row[7] for row in ads if len(row)>7 and row[7]}
    cursor.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='jade_ad_media'")
    if not cursor.fetchone():
        return not tokens
    cursor.execute("SELECT token,created FROM jade_ad_media WHERE owner=%s", [owner])
    existing = dict(cursor.fetchall())
    if not tokens.issubset(existing):
        return False
    for token, created in existing.items():
        if token in tokens and created:
            cursor.execute("UPDATE jade_ad_media SET created=0 WHERE owner=%s AND token=%s", [owner, token])
        elif not created and token not in tokens:
            cursor.execute("DELETE FROM jade_ad_media WHERE owner=%s AND token=%s", [owner, token])
    return True
