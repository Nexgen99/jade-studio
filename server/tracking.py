"""Private Django module for Jade Studio. Install tables once before enabling routes."""
import json
import re
import secrets
import datetime as dt
from urllib.parse import urlsplit, urlunsplit, urlencode, unquote_plus

from django.core.exceptions import ValidationError
from django.core.validators import URLValidator
from django.db import connection, transaction, IntegrityError
from django.http import JsonResponse, HttpResponseRedirect, HttpResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from workspace import read_workspace


def install():
    with transaction.atomic(), connection.cursor() as db:
        db.execute("""CREATE TABLE IF NOT EXISTS campaign_link(
            code TEXT PRIMARY KEY COLLATE NOCASE,
            owner INTEGER NOT NULL REFERENCES auth_user(id) ON DELETE CASCADE,
            publication TEXT NOT NULL, campaign TEXT NOT NULL, source TEXT NOT NULL,
            medium TEXT NOT NULL, destination TEXT NOT NULL, affiliate TEXT NOT NULL,
            product TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1,
            expires TEXT, created TEXT NOT NULL)""")
        db.execute("CREATE INDEX IF NOT EXISTS link_owner ON campaign_link(owner,created)")
        db.execute("""CREATE TABLE IF NOT EXISTS campaign_click(
            id TEXT PRIMARY KEY, code TEXT NOT NULL REFERENCES campaign_link(code) ON DELETE CASCADE,
            clicked TEXT NOT NULL)""")
        db.execute("CREATE INDEX IF NOT EXISTS clicks_by_link ON campaign_click(code,clicked)")


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat()


def destination(row, host):
    name, raw, source, medium = row
    URLValidator(schemes=['http', 'https'])(raw)
    parts = urlsplit(raw)
    if (parts.username is not None or not parts.hostname or chr(92) in raw or
            any(ord(x) < 32 for x in raw) or
            parts.hostname.lower().rstrip('.') in {host.lower(), 'jade-studio.ca', 'dev.jade-studio.ca'}
            and (parts.path.startswith('/r/') or parts.path.startswith('/api/'))):
        raise ValueError()
    tags = dict(utm_source=source, utm_medium=medium, utm_campaign=name)
    # Preserve existing affiliate query values and fragments, replacing only our UTM keys.
    params = [p for p in parts.query.split('&') if p and unquote_plus(p.split('=', 1)[0]) not in tags]
    params.append(urlencode(tags))
    result = urlunsplit(parts._replace(query='&'.join(params)))
    if len(result) > 4096:
        raise ValueError()
    return result


def listing(owner, days):
    since = (dt.datetime.now(dt.timezone.utc)-dt.timedelta(days=days)).isoformat() if days else ''
    with connection.cursor() as db:
        db.execute("""SELECT l.code,l.publication,l.campaign,l.source,l.medium,l.destination,
                    l.affiliate,l.product,l.enabled,l.expires,l.created,count(c.id) AS clicks,
                    max(c.clicked) AS latest
                    FROM campaign_link l LEFT JOIN campaign_click c
                    ON c.code=l.code AND c.clicked >= %s
                    WHERE l.owner=%s GROUP BY l.code ORDER BY l.created DESC""", [since,owner])
        keys = [field[0] for field in db.description]
        return JsonResponse({'links':[dict(zip(keys, row)) for row in db.fetchall()]})


@never_cache
@csrf_protect
def manage(request):
    if not request.user.is_authenticated or not request.user.is_active:
        return JsonResponse({},status=401)
    owner = request.user.pk
    if request.method == 'GET':
        days = request.GET.get('days','0')
        if days not in ('0','7','30','90'):
            return JsonResponse({},status=400)
        return listing(owner,int(days))
    if request.method != 'POST' or request.content_type != 'application/json':
        return JsonResponse({},status=405)
    try:
        data = json.loads(request.body)
        if not isinstance(data,dict):
            raise ValueError()
        def field(key,limit=120):
            val=data.get(key,'')
            if not isinstance(val,str) or len(val)>limit:
                raise ValueError()
            return val.strip()
        code=field('code',40)
        if data.get('action')=='toggle' and type(data.get('enabled')) is bool:
            with connection.cursor() as db:
                db.execute("UPDATE campaign_link SET enabled=%s WHERE owner=%s AND code=%s",
                           [int(data['enabled']),owner,code])
                return JsonResponse({},status=200 if db.rowcount else 404)
        if data.get('action')!='create':
            raise ValueError()
        code=code or secrets.token_urlsafe(9)
        publication=field('publication')
        expires=field('expires',40) or None
        if expires:
            instant=dt.datetime.fromisoformat(expires.replace('Z','+00:00'))
            if not instant.tzinfo:
                raise ValueError()
            expires=instant.astimezone(dt.timezone.utc).isoformat()
            if expires<=now():
                raise ValueError()
        if not publication or not re.fullmatch('[a-zA-Z0-9_-]{4,40}',code):
            raise ValueError()
        row=data.get('link')
        lists=read_workspace(owner,True)['lists']
        if not isinstance(row,list) or len(row)!=4 or row not in lists[10]:
            raise ValueError()
        affiliate=field('affiliate',2048)
        product=field('product',2048)
        if affiliate and not any(r[1]==affiliate for r in lists[14]):
            raise ValueError()
        if product and not any(r[0]==product for r in lists[11]):
            raise ValueError()
        url=destination(row,request.get_host().split(':')[0])
        with transaction.atomic(),connection.cursor() as db:
            db.execute("""INSERT INTO campaign_link
                (code,owner,publication,campaign,source,medium,destination,affiliate,product,expires,created)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
                [code,owner,publication,row[0],row[2],row[3],url,affiliate,product,expires,now()])
        return JsonResponse({'code':code},status=201)
    except IntegrityError:
        return JsonResponse({},status=409)
    except (ValueError,ValidationError,OverflowError):
        return JsonResponse({},status=400)


@never_cache
def follow(request,code):
    if request.method not in ('GET','HEAD'):
        return HttpResponse(status=405)
    instant=now()
    with connection.cursor() as db:
        db.execute("""SELECT l.code,l.destination FROM campaign_link l JOIN auth_user u ON u.id=l.owner
            WHERE l.code=%s AND l.enabled=1 AND u.is_active=1 AND (l.expires IS NULL OR l.expires>%s)""",
            [code,instant])
        row=db.fetchone()
        if not row:
            return HttpResponse(status=404)
        response=HttpResponseRedirect(row[1])
        response['Referrer-Policy']='no-referrer'
        response['X-Robots-Tag']='noindex, nofollow'
        if request.method=='GET' and 'prefetch' not in (request.headers.get('Sec-Purpose','')+request.headers.get('Purpose','')).lower():
            db.execute("INSERT INTO campaign_click(id,code,clicked) VALUES (%s,%s,%s)",
                       [secrets.token_urlsafe(18),row[0],instant])
        return response

