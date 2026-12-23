"""Jade Studio transactional mail. The calling service supplies the signed URL."""
from email.mime.image import MIMEImage
from email.utils import make_msgid, parseaddr
from pathlib import Path

from django.core.mail import EmailMultiAlternatives
from django.template import Context, Engine

ROOT = Path(__file__).resolve().parent
TEMPLATE = Engine().from_string((ROOT / "message.html").read_text(encoding="utf-8"))
LOGO = (ROOT / "logo.png").read_bytes()

COPY = {
    "fr": {
        "support": "Besoin d’aide ?",
        "verify": (
            "Confirmez votre adresse courriel",
            "Création de compte",
            "Bienvenue sur Jade Studio !",
            "Confirmez votre adresse courriel pour activer votre compte et accéder à votre tableau de bord.",
            "Confirmer mon adresse",
            "Ce lien est valide pendant 24 heures.",
            "Si vous n’avez pas créé de compte, ignorez ce courriel.",
        ),
        "reset": (
            "Réinitialisez votre mot de passe",
            "Sécurité du compte",
            "Choisissez un nouveau mot de passe",
            "Nous avons reçu une demande de réinitialisation du mot de passe de votre compte Jade Studio.",
            "Réinitialiser mon mot de passe",
            "Ce lien est valide pendant 20 minutes.",
            "Si vous n’avez pas fait cette demande, ignorez ce courriel. Votre mot de passe restera inchangé.",
        ),
    },
    "en": {
        "support": "Need help?",
        "verify": (
            "Confirm your email address",
            "Account activation",
            "Welcome to Jade Studio!",
            "Confirm your email address to activate your account and access your dashboard.",
            "Confirm my email",
            "This link is valid for 24 hours.",
            "If you didn’t create an account, you can ignore this email.",
        ),
        "reset": (
            "Reset your password",
            "Account security",
            "Choose a new password",
            "We received a request to reset the password for your Jade Studio account.",
            "Reset my password",
            "This link is valid for 20 minutes.",
            "If you didn’t request this change, you can ignore this email. Your password will stay the same.",
        ),
    },
    "es": {
        "support": "¿Necesitas ayuda?",
        "verify": (
            "Confirma tu correo electrónico",
            "Activación de cuenta",
            "¡Te damos la bienvenida a Jade Studio!",
            "Confirma tu correo electrónico para activar tu cuenta y acceder a tu panel.",
            "Confirmar mi correo",
            "Este enlace es válido durante 24 horas.",
            "Si no has creado una cuenta, puedes ignorar este mensaje.",
        ),
        "reset": (
            "Restablece tu contraseña",
            "Seguridad de la cuenta",
            "Elige una nueva contraseña",
            "Hemos recibido una solicitud para restablecer la contraseña de tu cuenta de Jade Studio.",
            "Restablecer mi contraseña",
            "Este enlace es válido durante 20 minutos.",
            "Si no solicitaste este cambio, ignora este mensaje. Tu contraseña seguirá siendo la misma.",
        ),
    },
}


def account_email(sender, recipient, url, lang, reset=False):
    language = lang if lang in COPY else "en"
    copy = COPY[language]
    fields = ("subject", "category", "heading", "intro", "action", "expiry", "notice")
    data = dict(zip(fields, copy["reset" if reset else "verify"]))
    address = parseaddr(sender)[1]
    cid = make_msgid(domain="jade-studio.ca")
    data.update(lang=language, support=copy["support"], address=address,
                url=url, logo=cid[1:-1])
    plain = "\n\n".join((data["heading"], data["intro"], data["action"] + "\n" + url,
                         data["expiry"], data["notice"], "Jade Studio · " + address))
    message = EmailMultiAlternatives(
        "Jade Studio — " + data["subject"], plain, f"Jade Studio <{address}>", [recipient]
    )
    message.attach_alternative(TEMPLATE.render(Context(data)), "text/html")
    message.mixed_subtype = "related"
    logo = MIMEImage(LOGO, _subtype="png")
    logo.add_header("Content-ID", cid)
    logo.add_header("Content-Disposition", "inline")
    message.attach(logo)
    return message
