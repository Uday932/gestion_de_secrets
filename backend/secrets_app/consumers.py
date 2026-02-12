"""
WebSocket consumer pour le compteur de secrets en temps réel.
"""

import json

from channels.generic.websocket import AsyncWebsocketConsumer


class SecretCountConsumer(AsyncWebsocketConsumer):
    """Consumer WebSocket diffusant le nombre de secrets actifs."""

    async def connect(self):
        """Connexion au groupe de diffusion."""
        await self.channel_layer.group_add("secrets_count", self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        """Déconnexion du groupe."""
        await self.channel_layer.group_discard("secrets_count", self.channel_name)

    async def send_count(self, event):
        """Envoie le compteur mis à jour au client."""
        await self.send(text_data=json.dumps({"count": event["count"]}))
