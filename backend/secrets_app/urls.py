from django.urls import path

from . import views

app_name = "secrets_app"

urlpatterns = [
    path("secrets/", views.create_secret, name="create"),
    path("secrets/admin/", views.list_secrets, name="admin-list"),
    path("secrets/count/", views.active_count, name="count"),
    path("secrets/<uuid:secret_id>/", views.retrieve_secret, name="retrieve"),
]
