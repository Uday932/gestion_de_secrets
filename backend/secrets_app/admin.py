from django.contrib import admin

from .models import Secret


@admin.register(Secret)
class SecretAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "is_file",
        "file_name",
        "created_at",
        "expires_at",
        "max_retrievals",
        "retrieval_count",
        "is_expired",
    ]
    list_filter = ["is_file", "created_at"]
    search_fields = ["id"]
    readonly_fields = [
        "id",
        "encrypted_content",
        "salt",
        "password_hash",
        "created_at",
        "retrieval_count",
    ]
