"""Validation of newly chosen passwords for sign-up and password reset."""
from unicodedata import category


def valid_new_password(value):
    return (
        isinstance(value, str)
        and 12 <= len(value) <= 256
        and any(category(char) == "Lu" for char in value)
        and any(category(char)[0] in ("P", "S") for char in value)
    )
