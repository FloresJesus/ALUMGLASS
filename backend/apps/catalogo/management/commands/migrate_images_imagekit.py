"""Sube a ImageKit las fotos de productos y croquis que aún están en disco local
y enlaza las URLs antiguas con su fileId de ImageKit.

Uso (con las variables IMAGEKIT_* definidas en backend/.env):
    docker compose exec backend python manage.py migrate_images_imagekit
"""

import os
import urllib.parse
from pathlib import Path

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage, storages
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.catalogo.models import FotografiaProducto
from apps.solicitudes.models import SolicitudCotizacion


class Command(BaseCommand):
    help = "Migra las imágenes locales de productos y croquis a ImageKit."

    def _mapa_imagekit(self, backend):
        mapa = {}
        skip = 0
        limit = 1000
        for _ in range(20):
            data = backend._management_request(
                f"https://api.imagekit.io/v1/files?path=/{backend.folder}&limit={limit}&skip={skip}"
            )
            if not isinstance(data, list) or not data:
                break
            for item in data:
                mapa[item.get("name")] = (item.get("fileId"), item.get("filePath"))
            if len(data) < limit:
                break
            skip += limit
        return mapa

    def _enlazar(self, nombre, mapa):
        filename = os.path.basename(urllib.parse.urlparse(nombre).path)
        item = mapa.get(filename)
        if not item or not item[0] or not item[1]:
            return None
        return f"ik:{item[0]}:{item[1]}"

    @transaction.atomic
    def handle(self, *args, **options):
        backend = storages["default"]
        if "ImageKit" not in type(backend).__name__:
            raise CommandError(
                "El almacenamiento actual no es ImageKit. Define IMAGEKIT_PRIVATE_KEY y "
                "IMAGEKIT_URL_ENDPOINT en backend/.env y reinicia el backend."
            )

        media_root = Path(settings.MEDIA_ROOT)
        mapa = self._mapa_imagekit(backend)
        subidas = 0
        enlazadas = 0
        omitidas = 0

        for foto in list(FotografiaProducto.objects.all()):
            nombre = foto.archivo.name
            if nombre.startswith("ik:"):
                omitidas += 1
                continue
            if nombre.startswith(("http://", "https://")):
                nuevo = self._enlazar(nombre, mapa)
                if nuevo:
                    FotografiaProducto.objects.filter(pk=foto.pk).update(archivo=nuevo)
                    enlazadas += 1
                else:
                    self.stderr.write(f"No se encontró en ImageKit: {nombre}")
                continue
            ruta = media_root / nombre
            if not ruta.exists():
                self.stderr.write(f"No existe el archivo local: {nombre}")
                continue
            nuevo_nombre = default_storage.save(nombre, ContentFile(ruta.read_bytes()))
            FotografiaProducto.objects.filter(pk=foto.pk).update(archivo=nuevo_nombre)
            subidas += 1

        for solicitud in list(SolicitudCotizacion.objects.exclude(croquis="")):
            nombre = solicitud.croquis.name
            if nombre.startswith("ik:"):
                omitidas += 1
                continue
            if nombre.startswith(("http://", "https://")):
                nuevo = self._enlazar(nombre, mapa)
                if nuevo:
                    SolicitudCotizacion.objects.filter(pk=solicitud.pk).update(croquis=nuevo)
                    enlazadas += 1
                else:
                    self.stderr.write(f"No se encontró en ImageKit: {nombre}")
                continue
            ruta = media_root / nombre
            if not ruta.exists():
                self.stderr.write(f"No existe el croquis local: {nombre}")
                continue
            nuevo_nombre = default_storage.save(nombre, ContentFile(ruta.read_bytes()))
            SolicitudCotizacion.objects.filter(pk=solicitud.pk).update(croquis=nuevo_nombre)
            subidas += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"ImageKit: {subidas} subidos, {enlazadas} URLs enlazadas, {omitidas} ya estaban listos."
            )
        )
