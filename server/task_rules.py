"""Jade Studio dev. Apply opt-in rules to one account at a time."""
import datetime as dt
import json
import sqlite3
import sys
from zoneinfo import ZoneInfo

MARK = 'jade-task-settings-v1'
TITLES = {
    'groups': ('Vérifier les publications en attente', 'Check pending posts', 'Revisar publicaciones pendientes'),
    'posts': ('Préparer les publications de demain', 'Prepare tomorrow’s posts', 'Preparar las publicaciones de mañana'),
    'ads': ('Comparer les performances des publicités', 'Review ad performance', 'Revisar el rendimiento de los anuncios'),
    'messages': ('Faire le suivi des contacts après 48 h', 'Follow up with contacts after 48 h', 'Contactar de nuevo a las 48 h'),
    'invites': ('Relancer les invitations sans réponse', 'Review unanswered invitations', 'Revisar invitaciones sin respuesta'),
    'comments': ('Répondre aux commentaires enregistrés', 'Reply to saved comments', 'Responder a comentarios guardados'),
    'help': ('Participer à l’entraide', 'Help the team', 'Ayudar al equipo'),
    'sales': ('Vérifier les commissions des ventes affiliées', 'Check affiliate commissions', 'Revisar comisiones de afiliación'),
    'links': ('Examiner les campagnes sans clic', 'Review campaigns with no clicks', 'Revisar campañas sin clics'),
    'products': ('Préparer le lancement des webinaires', 'Prepare webinar launches', 'Preparar lanzamientos de seminarios web'),
    'suggest': ('Revoir l’offre des groupes avec au moins 20 clics et aucune vente enregistrée', 'Review offers in groups with 20+ clicks and no recorded sales', 'Revisar ofertas con 20 clics o más y sin ventas registradas'),
    'stale': ('Revoir les tâches ouvertes depuis 7 jours', 'Review tasks open for 7 days', 'Revisar tareas abiertas desde hace 7 días'),
}

def field(row, i):
    return row[i] if len(row)>i else ''

def stamp(s):
    try:
        return dt.datetime.fromisoformat(s.replace('Z','+00:00')).timestamp()
    except (ValueError, OverflowError):
        return None

def apply(items, db, owner, now):
    if len(items)!=15:
        return
    tasks=items[8]
    marker=next((r for r in tasks if not r[0] and field(r,2)==MARK),None)
    if not marker:
        return
    p=json.loads(marker[3])
    if not any(p.get(k) is True for k in (*TITLES,'plan','carry')):
        return
    local=now.astimezone(ZoneInfo(p['zone'])).replace(tzinfo=None)
    day=local.date()
    today=day.isoformat()
    tomorrow=(day+dt.timedelta(days=1)).isoformat()
    lang={'fr':0,'es':2}.get(p.get('lang'),1)
    start=dt.time.fromisoformat(p.get('from','09:00'))
    end=dt.time.fromisoformat(p.get('until','17:00'))
    cutoff=now.timestamp()-48*3600
    seen=p.setdefault('generated',{})
    open_tasks=[r for r in tasks if r[0] and field(r,1)!='1']
    for r in open_tasks:
        if len(r)<18:
            r.extend(['']*(18-len(r)))
        r[16]=r[16] or today
        if p.get('carry') and r[2] and r[2][:10]<today:
            r[2]='' if p.get('plan') else today+r[2][10:]
    def add(key, tool, candidates):
        if not p.get(key) or not candidates or seen.get(key)==today:
            return
        if any(field(r,15)=='auto:'+key for r in open_tasks):
            return
        title=TITLES[key][lang]
        # Only display saved names, never message bodies.
        note=' · '.join(str(c)[:100] for c in candidates[:10])
        due='' if p.get('plan') else today+'T'+start.strftime('%H:%M')
        row=[title,'0',due,'2' if key in ('groups','messages','links') else '1','0',
             ('Suivi','Follow-up','Seguimiento')[lang],'#62eabb',tool,note,'','0','','','0','','auto:'+key,today,'']
        tasks.append(row)
        open_tasks.append(row)
        seen[key]=today
    add('groups','groups',[r[0] for r in items[6] if field(r,9)=='pending'])
    add('posts','posts',[r[0] for r in items[7] if field(r,2)==tomorrow and field(r,3) in ('0','1')])
    add('ads','ads',[r[0] for r in items[9]])
    add('messages','messages',[r[0] for r in items[3] if (stamp(field(r,2)) or float('inf'))<=cutoff])
    add('invites','invites',[r[0] for r in items[2] if field(r,5)=='1' and field(r,4)<=today])
    add('comments','comments',[r[0] for r in items[0]])
    add('help','help',[r[0] for r in items[1]])
    add('sales','sales',[r[0] for r in items[13] if field(r,4)])
    add('products','products',[r[0] for r in items[11] if field(r,1)=='0'])
    add('stale','calendar',[r[0] for r in open_tasks if r[16] and r[16]<=(day-dt.timedelta(days=7)).isoformat() and r[15]!='auto:stale'])
    if p.get('links') or p.get('suggest'):
        links=db.execute("""SELECT l.code,l.campaign,l.created,count(c.id)
            FROM campaign_link l LEFT JOIN campaign_click c ON c.code=l.code
            WHERE l.owner=? AND l.enabled=1 AND (l.expires IS NULL OR l.expires='' OR l.expires>?)
            GROUP BY l.code""",(owner,now.isoformat())).fetchall()
        add('links','links',[name for code,name,created,count in links if not count and (stamp(created) or float('inf'))<=cutoff])
        clicks={code:n for code,_,_,n in links}
        add('suggest','groups',[r[0] for r in items[6] if field(r,7) in ('','0') and
            sum(clicks.get(code.strip(),0) for code in set(field(r,6).split(',')))>=20])
    marker[3]=json.dumps(p,ensure_ascii=False,separators=(',',':'))
    if len(marker[3])>2048:
        raise ValueError('settings too long')
    if not p.get('plan'):
        return
    busy=set()
    for value in [field(r,2) for r in open_tasks]+[r[0] for r in items[4]]:
        if value:
            try:
                busy.add(dt.datetime.fromisoformat(value).replace(second=0,microsecond=0,tzinfo=None))
            except ValueError:
                continue
    def slots():
        for delta in range(60):
            date=day+dt.timedelta(days=delta)
            if date.weekday() not in p.get('days',[]):
                continue
            at=dt.datetime.combine(date,start)
            step=dt.timedelta(minutes=30)
            while at+step<=dt.datetime.combine(date,end):
                if at>=local and not any(at+dt.timedelta(minutes=m) in busy for m in range(-29,30)):
                    yield at.isoformat(timespec='minutes')
                at+=step
    pending=sorted((r for r in open_tasks if not r[2] and r[4]!='2'),key=lambda r:r[3] or '1',reverse=True)
    for row,slot in zip(pending,slots()):
        row[2]=slot

def run(db,now):
    errors=0
    for owner,raw,rev in db.execute("SELECT owner,items,revision FROM workspace WHERE instr(items,?)>0",(MARK,)).fetchall():
        try:
            items=json.loads(raw)
            apply(items,db,owner,now)
            if items!=json.loads(raw):
                with db:
                    db.execute("UPDATE workspace SET items=?,revision=revision+1 WHERE owner=? AND revision=?",
                               (json.dumps(items,ensure_ascii=False),owner,rev))
        except (ValueError,TypeError,KeyError,IndexError,AttributeError,OverflowError,sqlite3.Error) as exc:
            print(type(exc).__name__,file=sys.stderr)
            errors+=1
    return errors

if __name__=='__main__':
    con=sqlite3.connect('file:/var/lib/jade-dev/accounts.sqlite3?mode=rw',uri=True,timeout=5)
    try:
        sys.exit(bool(run(con,dt.datetime.now(dt.timezone.utc))))
    finally:
        con.close()
