from uuid import uuid4

from rest_framework import serializers


def validar_imagen(archivo):
    extensiones = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}
    extension = extensiones.get(archivo.image.format)
    if not extension or archivo.size > 5 * 1024 * 1024:
        raise serializers.ValidationError("Sube una imagen JPEG, PNG o WebP de hasta 5 MB.")
    archivo.name = f"{uuid4().hex}{extension}"
    return archivo
