"""
Utilitaires de chiffrement pour les secrets.

Utilise Fernet (AES-128-CBC) avec une clé dérivée du mot de passe
utilisateur via PBKDF2-HMAC-SHA256.
"""

import base64
import os

from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC


def derive_key(password: str, salt: bytes) -> bytes:
    """Dérive une clé Fernet à partir d'un mot de passe et d'un sel."""
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=480_000,
    )
    key = base64.urlsafe_b64encode(kdf.derive(password.encode()))
    return key


def encrypt_secret(plaintext: bytes, password: str) -> tuple[bytes, bytes]:
    """
    Chiffre un contenu avec le mot de passe utilisateur.

    Returns:
        tuple: (données_chiffrées, sel)
    """
    salt = os.urandom(16)
    key = derive_key(password, salt)
    fernet = Fernet(key)
    encrypted = fernet.encrypt(plaintext)
    return encrypted, salt


def decrypt_secret(encrypted_data: bytes, password: str, salt: bytes) -> bytes:
    """
    Déchiffre un contenu avec le mot de passe utilisateur.

    Returns:
        bytes: Le contenu déchiffré.

    Raises:
        cryptography.fernet.InvalidToken: Si le mot de passe est incorrect.
    """
    key = derive_key(password, salt)
    fernet = Fernet(key)
    return fernet.decrypt(encrypted_data)
