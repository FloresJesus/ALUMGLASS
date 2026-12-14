"""Almacenamiento opcional en ImageKit.io para archivos subidos.

Si IMAGEKIT_PRIVATE_KEY e IMAGEKIT_URL_ENDPOINT están definidos, los archivos
(subidas de productos, croquis) se envían a ImageKit y en la base de datos se
guarda la URL pública. Si no están configurados, Django usa almacenamiento
local (MEDIA_ROOT).
"""

import base64
import json
import logging
import mimetypes
import os
import time
import urllib.parse
import urllib.request
import uuid

from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible

logger = logging.getLogger(__name__)


@deconstructible
class ImageKitStorage(Storage):
    def __init__(self, private_key=None, url_endpoint=None, folder=None):
        self.private_key = private_key or os.environ.get("IMAGEKIT_PRIVATE_KEY", "")
        self.url_endpoint = (url_endpoint or os.environ.get("IMAGEKIT_URL_ENDPOINT", "")).rstrip("/")
        self.folder = (folder or os.environ.get("IMAGEKIT_FOLDER") or "alumglass").strip("/")

    def _open(self, name, mode="rb"):
        raise NotImplementedError("La lectura directa desde ImageKit no está soportada.")

    def _save(self, name, content):
        filename = f"{uuid.uuid4().hex}{os.path.splitext(name)[1] or '.jpg'}"
        data = content.read()
        content_type = mimetypes.guess_type(filename)[0] or "application/octet-stream"

        boundary = f"----alumglass{uuid.uuid4().hex}"
        parts = []

        def field(key, value):
            parts.append(
                f"--{boundary}\r\nContent-Disposition: form-data; name=\"{key}\"\r\n\r\n{value}\r\n".encode()
            )

        field("fileName", filename)
        field("folder", f"/{self.folder}")
        field("useUniqueFileName", "true")
        parts.append(
            (
                f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{filename}\"\r\n"
                f"Content-Type: {content_type}\r\n\r\n"
            ).encode()
            + data
            + b"\r\n"
        )
        parts.append(f"--{boundary}--\r\n".encode())
        body = b"".join(parts)

        request = urllib.request.Request(
            "https://upload.imagekit.io/api/v1/files/upload",
            data=body,
            method="POST",
            headers={
                "Authorization": "Basic "
                + base64.b64encode(f"{self.private_key}:".encode()).decode(),
                "Content-Type": f"multipart/form-data; boundary={boundary}",
            },
        )
        with urllib.request.urlopen(request, timeout=30) as response:
            payload = json.loads(response.read().decode())
        file_id = payload.get("fileId")
        file_path = payload.get("filePath")
        if file_id and file_path:
            # Se guarda el fileId para poder borrar el archivo directamente en ImageKit.
            return f"ik:{file_id}:{file_path}"
        return payload.get("url") or file_path or filename

    def _parse_imagekit_name(self, name):
        if not name.startswith("ik:"):
            return None
        parts = name.split(":", 2)
        if len(parts) != 3:
            return None
        return parts[1], parts[2]

    def url(self, name):
        if name.startswith(("http://", "https://")):
            return name
        parsed = self._parse_imagekit_name(name)
        if parsed:
            return f"{self.url_endpoint}{parsed[1]}"
        return f"{self.url_endpoint}/{name.lstrip('/')}"

    def exists(self, name):
        return True

    def get_available_name(self, name, max_length=None):
        # ImageKit genera un nombre único; no se debe consultar exists() en bucle.
        return self.get_valid_name(name)

    def _authorization(self):
        token = base64.b64encode(f"{self.private_key}:".encode()).decode()
        return f"Basic {token}"

    def _management_request(self, url, method="GET"):
        request = urllib.request.Request(
            url,
            method=method,
            headers={"Authorization": self._authorization()},
        )
        with urllib.request.urlopen(request, timeout=20) as response:
            if response.status == 204:
                return None
            raw = response.read()
            return json.loads(raw.decode()) if raw else None

    def _filename_from_name(self, name):
        if name.startswith(("http://", "https://")):
            return os.path.basename(urllib.parse.urlparse(name).path)
        return os.path.basename(name)

    def _find_file_id(self, name):
        filename = self._filename_from_name(name)
        limit = 1000
        skip = 0
        for _ in range(20):
            data = self._management_request(
                f"https://api.imagekit.io/v1/files?path=/{self.folder}&limit={limit}&skip={skip}"
            )
            if not isinstance(data, list) or not data:
                break
            for item in data:
                if (
                    item.get("name") == filename
                    or self._filename_from_name(item.get("url", "")) == filename
                ):
                    return item.get("fileId")
            if len(data) < limit:
                break
            skip += limit
        return None

    def delete(self, name):
        try:
            parsed = self._parse_imagekit_name(name)
            if parsed:
                self._management_request(
                    f"https://api.imagekit.io/v1/files/{parsed[0]}", method="DELETE"
                )
                return None
            # Compatibilidad con URLs antiguas: ImageKit indexa con un pequeño retraso.
            for intento in range(4):
                file_id = self._find_file_id(name)
                if file_id:
                    self._management_request(
                        f"https://api.imagekit.io/v1/files/{file_id}", method="DELETE"
                    )
                    return None
                if intento < 3:
                    time.sleep(1 + intento)
        except Exception:
            logger.warning("No se pudo eliminar %s de ImageKit", name, exc_info=True)
        return None

    def size(self, name):
        return 0

    def get_valid_name(self, name):
        return os.path.basename(name)
