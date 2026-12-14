from io import BytesIO
from tempfile import TemporaryDirectory

from django.contrib.auth.models import Group
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from apps.solicitudes.models import SolicitudCotizacion
from apps.usuarios.models import Cliente, Rol, Usuario

from .models import Favorito


class CatalogoAPITests(TestCase):
    def setUp(self):
        self.admin = APIClient()
        administrador = Usuario.objects.create_user("admin", email="admin@example.org")
        administrador.groups.add(Group.objects.get(name=Rol.ADMINISTRADOR))
        self.admin.force_authenticate(administrador)
        self.cliente = self.crear_cliente("cliente")
        self.otro_cliente = self.crear_cliente("otro")
        self.publico = APIClient()
        categoria = self.admin.post(
            "/api/categorias/", {"nombre": "Ventanas", "requiere_visita": True}, format="json",
        )
        self.assertEqual(categoria.status_code, 201, categoria.data)
        self.categoria_id = categoria.data["id"]
        producto = self.admin.post(
            "/api/productos/",
            {"nombre": "Ventana corrediza", "categoria_id": self.categoria_id, "precio_referencial": "100.00"},
            format="json",
        )
        self.assertEqual(producto.status_code, 201, producto.data)
        self.producto_id = producto.data["id"]
        self.url = f"/api/productos/{self.producto_id}/"
        self.favorito_url = f"/api/favoritos/{self.producto_id}/"

    def crear_cliente(self, nombre):
        api = APIClient()
        usuario = Usuario.objects.create_user(nombre, email=f"{nombre}@example.org")
        usuario.groups.add(Group.objects.get(name=Rol.CLIENTE))
        Cliente.objects.create(usuario=usuario, direccion="Oruro")
        api.force_authenticate(usuario)
        return api

    def test_catalogo_filtros_y_permisos(self):
        resultado = self.publico.get(f"/api/productos/?buscar=corrediza&categoria_id={self.categoria_id}")
        self.assertEqual([producto["id"] for producto in resultado.data], [self.producto_id])
        self.assertTrue(self.publico.get(self.url).data["requiere_visita"])
        self.assertEqual(self.cliente.patch(self.url, {"activo": False}).status_code, 403)
        self.assertEqual(self.admin.patch(self.url, {"activo": False}).status_code, 200)
        self.assertEqual(self.publico.get(self.url).status_code, 404)
        self.assertEqual(self.publico.get("/api/productos/?activo=false").data, [])
        self.assertEqual(self.admin.get("/api/productos/?activo=false").data[0]["id"], self.producto_id)
        self.assertEqual(self.admin.patch(
            f"/api/categorias/{self.categoria_id}/", {"requiere_visita": False}
        ).status_code, 200)
        self.assertFalse(self.admin.get(self.url).data["requiere_visita"])

    def test_estimacion_y_retiro_de_opcion_con_historial(self):
        respuesta = self.admin.post(
            self.url + "opciones/", {"tipo": "color", "valor": "Blanco", "por_defecto": True}, format="json",
        )
        self.assertEqual(respuesta.status_code, 201, respuesta.data)
        opcion = respuesta.data["id"]
        estimar = self.url + "estimar-precio/"
        respuesta = self.publico.post(estimar, {"opciones_ids": [opcion]}, format="json")
        self.assertEqual(respuesta.data["precio_estimado"], "100.00")
        self.assertEqual(self.publico.post(estimar, {"opciones_ids": [9999]}, format="json").status_code, 400)
        solicitud = SolicitudCotizacion.objects.create(
            producto_id=self.producto_id, cliente=Cliente.objects.get(usuario__username="cliente"),
        )
        solicitud.opciones.add(opcion)
        ruta_opcion = self.url + f"opciones/{opcion}/"
        self.assertEqual(self.admin.patch(ruta_opcion, {"valor": "Negro"}).status_code, 400)
        self.assertEqual(self.admin.delete(ruta_opcion).status_code, 204)
        self.assertEqual(self.publico.get(self.url).data["opciones"], [])
        self.assertEqual(solicitud.opciones.get().valor, "Blanco")
        self.assertEqual(self.publico.post(estimar, {"opciones_ids": [opcion]}, format="json").status_code, 400)

    def test_favoritos_idempotentes_y_privados(self):
        self.assertEqual(self.cliente.put(self.favorito_url).status_code, 201)
        self.assertEqual(self.cliente.put(self.favorito_url).status_code, 200)
        self.assertEqual(Favorito.objects.count(), 1)
        self.assertEqual(self.otro_cliente.get("/api/favoritos/").data, [])
        self.assertEqual(self.otro_cliente.delete(self.favorito_url).status_code, 204)
        self.assertEqual(self.cliente.get("/api/favoritos/").data[0]["producto"]["id"], self.producto_id)
        self.assertEqual(self.cliente.delete(self.favorito_url).status_code, 204)
        self.assertFalse(Favorito.objects.exists())

    def test_galeria_acepta_imagenes_y_rechaza_otros_archivos(self):
        ruta_fotos = self.url + "fotos/"
        invalida = SimpleUploadedFile("dibujo.png", b"texto", content_type="image/png")
        self.assertEqual(self.admin.post(ruta_fotos, {"archivo": invalida}).status_code, 400)
        with TemporaryDirectory() as media_root, override_settings(
            MEDIA_ROOT=media_root,
            STORAGES={
                "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
                "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
            },
        ):
            contenido = BytesIO()
            Image.new("RGB", (2, 2)).save(contenido, format="PNG")
            archivo = SimpleUploadedFile("ventana.png", contenido.getvalue(), content_type="image/png")
            respuesta = self.admin.post(ruta_fotos, {"archivo": archivo})
            self.assertEqual(respuesta.status_code, 201, respuesta.data)
            foto_id = respuesta.data["id"]
            fotos = self.publico.get(self.url).data["fotografias"]
            self.assertEqual([foto["id"] for foto in fotos], [foto_id])
            self.assertEqual(self.admin.delete(f"{ruta_fotos}{foto_id}/").status_code, 204)
            self.assertEqual(self.publico.get(self.url).data["fotografias"], [])
