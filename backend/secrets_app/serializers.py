from rest_framework import serializers


class SecretCreateSerializer(serializers.Serializer):
    """Sérialiseur pour la création d'un secret."""

    content = serializers.CharField(
        required=False,
        allow_blank=False,
        help_text="Contenu textuel du secret",
    )
    file = serializers.FileField(
        required=False,
        help_text="Fichier à chiffrer (bonus)",
    )
    password = serializers.CharField(
        min_length=1,
        help_text="Mot de passe pour protéger le secret",
    )
    expiry_minutes = serializers.IntegerField(
        required=False,
        min_value=1,
        max_value=43200,  # 30 jours max
        help_text="Durée de vie en minutes",
    )
    max_retrievals = serializers.IntegerField(
        required=False,
        min_value=1,
        max_value=1000,
        help_text="Nombre maximum de récupérations",
    )
    notify_email = serializers.EmailField(
        required=False,
        help_text="Email pour notification lors de la consultation",
    )

    def validate(self, data):
        """Vérifie qu'au moins un contenu (texte ou fichier) est fourni."""
        if not data.get("content") and not data.get("file"):
            raise serializers.ValidationError(
                "Vous devez fournir un contenu textuel ou un fichier."
            )
        if data.get("content") and data.get("file"):
            raise serializers.ValidationError(
                "Vous ne pouvez pas fournir à la fois un contenu textuel et un fichier."
            )
        if not data.get("expiry_minutes") and not data.get("max_retrievals"):
            raise serializers.ValidationError(
                "Vous devez fournir une durée d'expiration ou un nombre maximum de récupérations."
            )
        return data


class SecretRetrieveSerializer(serializers.Serializer):
    """Sérialiseur pour la récupération d'un secret."""

    password = serializers.CharField(
        min_length=1,
        help_text="Mot de passe pour déchiffrer le secret",
    )


class SecretListSerializer(serializers.Serializer):
    """Sérialiseur pour la liste des secrets (admin)."""

    id = serializers.UUIDField()
    is_file = serializers.BooleanField()
    file_name = serializers.CharField()
    expires_at = serializers.DateTimeField()
    max_retrievals = serializers.IntegerField()
    retrieval_count = serializers.IntegerField()
    notify_email = serializers.EmailField()
    created_at = serializers.DateTimeField()
    is_expired = serializers.BooleanField()
    expiry_type = serializers.CharField()
