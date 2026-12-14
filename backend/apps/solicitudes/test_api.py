from datetime import date, timedelta
from io import BytesIO
from tempfile import TemporaryDirectory

from django.contrib.auth.models import Group
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from apps.catalogo.models import Categoria, OpcionPersonalizacion, Producto
from apps.notificaciones.models import Notificacion
from apps.usuarios.models import Cliente, Rol, Usuario
from apps.visitas.agenda import DIAS
from apps.visitas.models import VisitaTecnica

from .models import SolicitudCotizacion
from .services import medidas_para_cotizar


class SolicitudesYVisitasAPITests(TestCase):
    def setUp(self):
        self.admin = self.crear_actor("administradora", Rol.ADMINISTRADOR)
        self.cliente = self.crear_actor("cliente", Rol.CLIENTE)
        self.otro = self.crear_actor("otro", Rol.CLIENTE)
        self.tecnico = self.crear_actor("tecnico", Rol.PERSONAL)
        self.ayudante = self.crear_actor("ayudante", Rol.PERSONAL)
        muebles = Categoria.objects.create(nombre="Muebles")
        ventanas = Categoria.objects.create(nombre="Ventanas", requiere_visita=True)
        self.mueble = Producto.objects.create(categoria=muebles, nombre="Vitrina", precio_referencial="150.00")
        self.ventana = Producto.objects.create(categoria=ventanas, nombre="Ventana", precio_referencial="125.00")
        self.opcion = OpcionPersonalizacion.objects.create(producto=self.mueble, tipo="color", valor="Blanco")
        self.fecha = date.today() + timedelta(days=7)
        self.turnos = {"fecha": self.fecha.isoformat(), "horario": "09:00"}
        self.configuracion = "/api/administracion/configuracion/visitas/"
        self.solicitudes = "/api/solicitudes/"

    def crear_actor(self, nombre, rol):
        usuario = Usuario.objects.create_user(nombre, email=f"{nombre}@example.org", first_name=nombre.title())
        usuario.groups.add(Group.objects.get(name=rol))
        if rol == Rol.CLIENTE:
            Cliente.objects.create(usuario=usuario, direccion="Oruro")
        api = APIClient()
        api.force_authenticate(usuario)
        api.usuario = usuario
        return api

    def configurar_agenda(self, anticipacion=24):
        respuesta = self.admin.patch(self.configuracion, {
            "anticipacion_minima_horas": anticipacion,
            "turnos_por_dia": {DIAS[self.fecha.weekday()]: ["10:00", "09:00"]},
        }, format="json")
        self.assertEqual(respuesta.status_code, 200, respuesta.data)

    def solicitar_visita(self, api):
        respuesta = api.post(self.solicitudes, {
            "producto_id": self.ventana.pk, "direccion_obra": "Av. Bolívar", **self.turnos,
        }, format="json")
        self.assertEqual(respuesta.status_code, 201, respuesta.data)
        self.assertFalse(respuesta.data["medidas_completas"])
        return respuesta.data["id"], respuesta.data["visitas_ids"][0]

    def confirmar(self, visita_id, **cambios):
        datos = {
            **self.turnos, "tecnico_id": self.tecnico.usuario.pk, "ayudante_id": self.ayudante.usuario.pk,
        }
        return self.admin.post(f"/api/visitas/{visita_id}/confirmar/", {**datos, **cambios}, format="json")

    def test_mueble_valida_opciones_adjunta_croquis_privado_y_queda_listo(self):
        medidas = {"ancho_cm": "120.00", "alto_cm": "90.00", "profundidad_cm": "35.00"}
        datos = {"producto_id": self.mueble.pk, "opciones_ids": [self.opcion.pk], **medidas}
        errores = self.cliente.post(self.solicitudes, {"producto_id": self.mueble.pk}, format="json")
        self.assertEqual(errores.status_code, 400)
        self.assertIn("profundidad_cm", errores.data)
        error_opcion = self.cliente.post(
            self.solicitudes, {**datos, "opciones_ids": [self.opcion.pk, self.opcion.pk]}, format="json"
        )
        self.assertEqual(error_opcion.status_code, 400)
        with TemporaryDirectory() as directorio, override_settings(
            MEDIA_ROOT=directorio,
            STORAGES={
                "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
                "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
            },
        ):
            imagen = BytesIO()
            Image.new("RGB", (2, 2)).save(imagen, format="PNG")
            contenido = imagen.getvalue()
            croquis = SimpleUploadedFile("plano.png", contenido, content_type="image/png")
            respuesta = self.cliente.post(self.solicitudes, {**datos, "croquis": croquis}, format="multipart")
            self.assertEqual(respuesta.status_code, 201, respuesta.data)
            self.assertEqual(respuesta.data["opciones_ids"], [self.opcion.pk])
            self.assertEqual(respuesta.data["precio_estimado"], "150.00")
            self.assertEqual(respuesta.data["visitas_ids"], [])
            self.assertTrue(respuesta.data["medidas_completas"])
            solicitud = SolicitudCotizacion.objects.get(pk=respuesta.data["id"])
            self.assertEqual(solicitud.cliente_id, self.cliente.usuario.pk)
            ruta = f"/api/solicitudes/{solicitud.pk}/croquis/"
            self.assertEqual(self.otro.get(ruta).status_code, 404)
            self.assertEqual(self.otro.get(f"/api/solicitudes/{solicitud.pk}/").status_code, 404)
            self.assertEqual(self.cliente.get(f"/media/{solicitud.croquis.name}").status_code, 404)
            descarga = self.cliente.get(ruta)
            self.assertEqual(descarga.status_code, 200)
            self.assertIn("attachment", descarga["Content-Disposition"])
            self.assertEqual(b"".join(descarga.streaming_content), contenido)
            self.assertEqual(self.admin.get(self.solicitudes, {"cliente_id": self.cliente.usuario.pk}).data[0]["id"], solicitud.pk)

    def test_agenda_evitar_doble_asignacion_y_habilitar_medidas(self):
        self.configurar_agenda()
        disponibilidad = "/api/visitas/disponibilidad/"
        self.assertEqual(self.cliente.get(disponibilidad, {"fecha": self.fecha}).data["horarios"], ["09:00", "10:00"])
        solicitud_id, primera = self.solicitar_visita(self.cliente)
        _, segunda = self.solicitar_visita(self.otro)
        self.assertEqual(self.confirmar(primera, ayudante_id=self.tecnico.usuario.pk).status_code, 400)
        confirmada = self.confirmar(primera)
        self.assertEqual(confirmada.status_code, 200, confirmada.data)
        self.assertEqual(confirmada.data["estado"], "programada")
        self.assertEqual(confirmada.data["tecnico_nombre"], "Tecnico")
        self.assertEqual(self.confirmar(
            segunda, tecnico_id=self.ayudante.usuario.pk, ayudante_id=self.tecnico.usuario.pk,
        ).status_code, 400)
        self.assertEqual(self.cliente.get(disponibilidad, {"fecha": self.fecha}).data["horarios"], ["10:00"])
        self.assertEqual(self.otro.get(f"/api/visitas/{primera}/").status_code, 404)
        self.assertEqual(self.tecnico.get("/api/visitas/?direccion=bolívar").data[0]["id"], primera)

        medidas = {"ancho_real_cm": "126.00", "alto_real_cm": "90.00"}
        ruta = f"/api/visitas/{primera}/medidas/"
        self.assertEqual(self.ayudante.patch(ruta, medidas, format="json").status_code, 403)
        registro = self.tecnico.patch(ruta, medidas, format="json")
        self.assertEqual(registro.status_code, 200, registro.data)
        self.assertEqual(registro.data["estado"], "realizada")
        corregido = self.admin.patch(ruta, {"ancho_real_cm": "127.00"}, format="json")
        self.assertEqual(corregido.status_code, 200, corregido.data)
        solicitud = SolicitudCotizacion.objects.get(pk=solicitud_id)
        self.assertEqual(str(medidas_para_cotizar(solicitud)["ancho_cm"]), "127.00")
        self.assertTrue(self.cliente.get(f"/api/solicitudes/{solicitud_id}/").data["medidas_completas"])

    def test_reprogramar_y_cancelar_aplican_el_plazo_y_liberan_turno(self):
        self.assertEqual(self.admin.get(self.configuracion).data["anticipacion_minima_horas"], None)
        self.assertEqual(self.cliente.patch(self.configuracion, {"anticipacion_minima_horas": 1}).status_code, 403)
        repetidos = self.admin.patch(self.configuracion, {
            "anticipacion_minima_horas": 24, "turnos_por_dia": {"lunes": ["10:00", "10:00"]},
        }, format="json")
        self.assertEqual(repetidos.status_code, 400)
        self.configurar_agenda()
        _, visita = self.solicitar_visita(self.cliente)
        self.assertEqual(self.confirmar(visita).status_code, 200)
        ruta = f"/api/visitas/{visita}/"
        nuevo_turno = {**self.turnos, "horario": "10:00"}
        self.assertEqual(self.otro.post(ruta + "cancelar/").status_code, 404)
        respuesta = self.cliente.post(ruta + "reprogramar/", nuevo_turno, format="json")
        self.assertEqual(respuesta.status_code, 200, respuesta.data)
        self.assertEqual(respuesta.data["horario"], "10:00:00")
        self.configurar_agenda(anticipacion=500)
        self.assertEqual(self.cliente.post(ruta + "cancelar/").status_code, 400)
        self.configurar_agenda()
        cancelada = self.cliente.post(ruta + "cancelar/")
        self.assertEqual(cancelada.status_code, 200, cancelada.data)
        self.assertEqual(cancelada.data["estado"], VisitaTecnica.Estado.CANCELADA)
        self.assertEqual(self.cliente.post(ruta + "cancelar/").status_code, 200)
        turnos = self.cliente.get("/api/visitas/disponibilidad/", {"fecha": self.fecha}).data["horarios"]
        self.assertEqual(turnos, ["09:00", "10:00"])
        avisos = Notificacion.objects.filter(id_entidad=visita, entidad="visita").order_by("id")
        self.assertEqual(
            list(avisos.values_list("tipo", flat=True)),
            ["visita_programada", "visita_reprogramada", "visita_cancelada"],
        )
