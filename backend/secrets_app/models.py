import uuid

from django.db import models
from django.utils import timezone


class Secret(models.Model):
    """Modèle représentant un secret chiffré."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    encrypted_content = models.BinaryField(
        help_text="Contenu chiffré avec Fernet (AES)"
    )
    salt = models.BinaryField(
        help_text="Sel utilisé pour la dérivation de clé PBKDF2"
    )
    password_hash = models.CharField(
        max_length=255,
        help_text="Hash bcrypt du mot de passe pour vérification",
    )
    is_file = models.BooleanField(
        default=False,
        help_text="Indique si le secret est un fichier",
    )
    file_name = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        help_text="Nom original du fichier",
    )
    expires_at = models.DateTimeField(
        blank=True,
        null=True,
        help_text="Date d'expiration (basée sur le temps)",
    )
    max_retrievals = models.PositiveIntegerField(
        blank=True,
        null=True,
        help_text="Nombre maximum de récupérations autorisées",
    )
    retrieval_count = models.PositiveIntegerField(
        default=0,
        help_text="Nombre de fois que le secret a été récupéré",
    )
    notify_email = models.EmailField(
        blank=True,
        null=True,
        help_text="Email à notifier lors de la consultation",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Secret"
        verbose_name_plural = "Secrets"

    def __str__(self):
        return f"Secret {self.id} (créé le {self.created_at})"

    @property
    def is_expired(self) -> bool:
        """Vérifie si le secret a expiré (par temps ou par nombre de récupérations)."""
        if self.expires_at and timezone.now() >= self.expires_at:
            return True
        if self.max_retrievals is not None and self.retrieval_count >= self.max_retrievals:
            return True
        return False

    @property
    def expiry_type(self) -> str:
        """Retourne le type d'expiration configuré."""
        if self.expires_at:
            return "time"
        if self.max_retrievals is not None:
            return "retrievals"
        return "none"
