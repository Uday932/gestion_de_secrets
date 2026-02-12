"""
Vues API pour la gestion des secrets.

Endpoints:
    POST /api/secrets/           -> Créer un secret
    POST /api/secrets/<uuid>/    -> Récupérer un secret (avec mot de passe)
    GET  /api/secrets/admin/     -> Lister tous les secrets
    GET  /api/secrets/count/     -> Nombre de secrets actifs
"""

import base64
from datetime import timedelta

import bcrypt
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from cryptography.fernet import InvalidToken
from django.core.mail import send_mail
from django.conf import settings
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import JSONParser, MultiPartParser, FormParser
from rest_framework.response import Response

from .encryption import decrypt_secret, encrypt_secret
from .models import Secret
from .serializers import (
    SecretCreateSerializer,
    SecretListSerializer,
    SecretRetrieveSerializer,
)


def _broadcast_count():
    """Diffuse le nombre de secrets actifs via WebSocket."""
    try:
        count = Secret.objects.filter(
            models.Q(expires_at__isnull=True) | models.Q(expires_at__gt=timezone.now())
        ).count()
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            "secrets_count",
            {"type": "send_count", "count": count},
        )
    except Exception:
        pass  # Ne pas bloquer l'API si le broadcast échoue


def _send_notification_email(secret, request):
    """Envoie un email de notification au créateur du secret (bonus)."""
    if not secret.notify_email:
        return

    user_agent = request.META.get("HTTP_USER_AGENT", "Inconnu")
    ip_address = request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR", "Inconnu"))

    try:
        send_mail(
            subject="🔓 Votre secret a été consulté",
            message=(
                f"Votre secret (ID: {secret.id}) vient d'être consulté.\n\n"
                f"User-Agent: {user_agent}\n"
                f"Adresse IP: {ip_address}\n"
                f"Date: {timezone.now().strftime('%d/%m/%Y à %H:%M:%S')}\n"
                f"Consultations: {secret.retrieval_count}/{secret.max_retrievals or '∞'}"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[secret.notify_email],
            fail_silently=True,
        )
    except Exception:
        pass  # Ne pas bloquer la récupération si l'email échoue


from . import models  # noqa: E402 – import circulaire évité


@api_view(["POST"])
@parser_classes([JSONParser, MultiPartParser, FormParser])
def create_secret(request):
    """Crée un nouveau secret chiffré."""
    serializer = SecretCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    # Déterminer le contenu à chiffrer
    is_file = False
    file_name = None

    if data.get("file"):
        content_bytes = data["file"].read()
        is_file = True
        file_name = data["file"].name
    else:
        content_bytes = data["content"].encode("utf-8")

    # Chiffrer le contenu
    password = data["password"]
    encrypted_content, salt = encrypt_secret(content_bytes, password)

    # Hasher le mot de passe pour vérification ultérieure
    password_hash = bcrypt.hashpw(
        password.encode("utf-8"), bcrypt.gensalt()
    ).decode("utf-8")

    # Calculer l'expiration
    expires_at = None
    if data.get("expiry_minutes"):
        expires_at = timezone.now() + timedelta(minutes=data["expiry_minutes"])

    # Créer le secret
    secret = Secret.objects.create(
        encrypted_content=encrypted_content,
        salt=salt,
        password_hash=password_hash,
        is_file=is_file,
        file_name=file_name,
        expires_at=expires_at,
        max_retrievals=data.get("max_retrievals"),
        notify_email=data.get("notify_email"),
    )

    # Diffuser le compteur mis à jour
    _broadcast_count()

    return Response(
        {
            "id": str(secret.id),
            "is_file": secret.is_file,
            "file_name": secret.file_name,
            "expires_at": secret.expires_at,
            "max_retrievals": secret.max_retrievals,
            "created_at": secret.created_at,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
def retrieve_secret(request, secret_id):
    """Récupère et déchiffre un secret protégé par mot de passe."""
    # Vérifier que le secret existe
    try:
        secret = Secret.objects.get(id=secret_id)
    except Secret.DoesNotExist:
        return Response(
            {"error": "Secret introuvable."},
            status=status.HTTP_404_NOT_FOUND,
        )

    # Vérifier l'expiration
    if secret.is_expired:
        return Response(
            {"error": "Ce secret a expiré."},
            status=status.HTTP_410_GONE,
        )

    # Valider le mot de passe
    serializer = SecretRetrieveSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    password = serializer.validated_data["password"]

    # Vérifier le mot de passe via bcrypt
    if not bcrypt.checkpw(
        password.encode("utf-8"),
        secret.password_hash.encode("utf-8"),
    ):
        return Response(
            {"error": "Mot de passe incorrect."},
            status=status.HTTP_403_FORBIDDEN,
        )

    # Déchiffrer le contenu
    try:
        decrypted = decrypt_secret(
            bytes(secret.encrypted_content),
            password,
            bytes(secret.salt),
        )
    except InvalidToken:
        return Response(
            {"error": "Impossible de déchiffrer le secret."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    # Incrémenter le compteur de récupérations
    secret.retrieval_count += 1
    secret.save(update_fields=["retrieval_count"])

    # Envoyer la notification email (bonus)
    _send_notification_email(secret, request)

    # Diffuser le compteur mis à jour
    _broadcast_count()

    # Retourner le secret
    if secret.is_file:
        response = HttpResponse(
            decrypted,
            content_type="application/octet-stream",
        )
        response["Content-Disposition"] = f'attachment; filename="{secret.file_name}"'
        return response

    return Response(
        {
            "content": decrypted.decode("utf-8"),
            "is_file": False,
            "retrieval_count": secret.retrieval_count,
            "max_retrievals": secret.max_retrievals,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def list_secrets(request):
    """Liste tous les secrets (interface d'administration)."""
    secrets = Secret.objects.all()
    serializer = SecretListSerializer(secrets, many=True)
    return Response(serializer.data)


@api_view(["GET"])
def active_count(request):
    """Retourne le nombre de secrets actifs (non expirés)."""
    now = timezone.now()
    count = 0
    for secret in Secret.objects.all():
        if not secret.is_expired:
            count += 1
    return Response({"count": count})
