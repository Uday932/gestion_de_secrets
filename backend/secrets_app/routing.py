from django.urls import path

from . import consumers

websocket_urlpatterns = [
    path("ws/secrets/count/", consumers.SecretCountConsumer.as_asgi()),
]
