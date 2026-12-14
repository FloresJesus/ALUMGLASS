from datetime import date, time, timedelta
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth.models import Group, Permission
from django.core import mail
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.catalogo.models import Categoria, Producto
from apps.notificaciones.models import Notificacion
from apps.pedidos.models import Pedido
from apps.solicitudes.models import SolicitudCotizacion
from apps.usuarios.models import Cliente, Rol, Usuario
from apps.visitas.models import VisitaTecnica

from .models import Cotizacion, Mensaje


@override_settings(MAILERS={"default": {"BACKEND": "django.core.mail.backends.locmem.EmailBackend"}})
class CotizacionesYPedidosAPITests(TestCase):
    def setUp(self):
        self.admin = self.crear_actor("admin", Rol.ADMINISTRADOR)
        self.cliente = self.crear_actor("cliente", Rol.CLIENTE)
        self.otro = self.crear_actor("otro", Rol.CLIENTE)
        self.personal = self.crear_actor("personal", Rol.PERSONAL)
        categoria = Categoria.objects.create(nombre="Muebles")
        self.producto = Producto.objects.create(categoria=categoria, nombre="Vitrina", precio_referencial=150)
        self.solicitud = SolicitudCotizacion.objects.create(
            cliente=self.cliente.usuario.cliente, producto=self.producto, ancho_cm=30, alto_cm=90, profundidad_cm=20,
        )
        self.fecha_entrega = (date.today() + timedelta(days=15)).isoformat()
        self.datos = {
            "costo_final": "100.00", "precio_final": "150.00", "fecha_entrega_estimada": self.fecha_entrega,
        }
        self.url = f"/api/solicitudes/{self.solicitud.pk}/cotizaciones/"

    def crear_actor(self, nombre, rol):
        usuario = Usuario.objects.create_user(nombre, email=f"{nombre}@example.org", first_name=nombre.title())
        usuario.groups.add(Group.objects.get(name=rol))
        if rol == Rol.CLIENTE:
            Cliente.objects.create(usuario=usuario, direccion="Oruro")
        api = APIClient()
        api.force_authenticate(usuario)
        api.usuario = usuario
        return api

    def cotizar(self):
        respuesta = self.admin.post(self.url, self.datos, format="json")
        self.assertEqual(respuesta.status_code, 201, respuesta.data)
        return respuesta.data["id"]

    def test_precio_interno_privado_y_reenvio_identico_no_duplica(self):
        with self.captureOnCommitCallbacks(execute=True):
            cotizacion_id = self.cotizar()
            respuesta = self.admin.post(self.url, self.datos, format="json")
            self.assertEqual(respuesta.status_code, 200)
            self.assertEqual(respuesta.data["id"], cotizacion_id)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, [self.cliente.usuario.email])
        ruta = f"/api/cotizaciones/{cotizacion_id}/"
        self.assertEqual(self.admin.get(ruta).data["costo_final"], "100.00")
        self.assertNotIn("costo_final", self.cliente.get(ruta).data)
        self.assertNotIn("costo_final", self.cliente.get(self.url).data[0])
        self.assertEqual(self.otro.get(ruta).status_code, 404)
        self.assertEqual(self.otro.get(self.url).status_code, 404)
        self.assertEqual(self.cliente.post(self.url, self.datos, format="json").status_code, 403)
        conflicto = self.admin.post(self.url, {**self.datos, "precio_final": "170.00"}, format="json")
        self.assertEqual(conflicto.status_code, 409)

    def test_visita_pendiente_impide_cotizar_y_medidas_reales_permiten(self):
        visita = VisitaTecnica.objects.create(
            solicitud=self.solicitud, direccion_obra="Av. Bolívar", fecha=date.today(), horario=time(9),
        )
        respuesta = self.admin.post(self.url, self.datos, format="json")
        self.assertEqual(respuesta.status_code, 400, respuesta.data)
        visita.estado = VisitaTecnica.Estado.REALIZADA
        visita.ancho_real_cm = Decimal("31.00")
        visita.alto_real_cm = Decimal("91.00")
        visita.save()
        self.cotizar()
        self.solicitud.refresh_from_db()
        self.assertEqual(self.solicitud.estado, SolicitudCotizacion.Estado.COTIZADA)

    def test_error_de_correo_conserva_la_cotizacion_y_el_aviso(self):
        with (
            patch("apps.notificaciones.services.send_mail", side_effect=OSError("SMTP no disponible")),
            self.assertLogs("django", level="ERROR"),
            self.captureOnCommitCallbacks(execute=True),
        ):
            cotizacion_id = self.cotizar()
        self.assertTrue(Cotizacion.objects.filter(pk=cotizacion_id).exists())
        self.assertTrue(Notificacion.objects.filter(
            entidad="cotizacion", id_entidad=cotizacion_id, usuario=self.cliente.usuario,
        ).exists())

    def test_pedir_cambios_conversar_y_rechazar_cierra_la_solicitud(self):
        cotizacion_id = self.cotizar()
        ruta = f"/api/cotizaciones/{cotizacion_id}/"
        self.assertEqual(self.otro.post(ruta + "solicitar-cambios/", {"mensaje": "Cambiar vidrio"}).status_code, 404)
        datos = {"mensaje": "¿Podemos cambiar el vidrio?"}
        for _ in range(2):
            respuesta = self.cliente.post(ruta + "solicitar-cambios/", datos, format="json")
            self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(Mensaje.objects.filter(cotizacion_id=cotizacion_id).count(), 1)
        self.solicitud.refresh_from_db()
        self.assertEqual(self.solicitud.estado, SolicitudCotizacion.Estado.EN_COTIZACION)
        respuesta = self.admin.post(ruta + "mensajes/", {"texto": "Sí, te envío un nuevo precio."}, format="json")
        self.assertEqual(respuesta.status_code, 201)
        self.assertEqual(self.otro.get(ruta + "mensajes/").status_code, 404)
        self.assertEqual([fila["remitente"] for fila in self.cliente.get(ruta + "mensajes/").data], ["cliente", "taller"])
        nueva = self.cotizar()
        self.assertNotEqual(nueva, cotizacion_id)
        self.assertEqual(self.cliente.post(ruta + "aceptar/").status_code, 409)
        self.assertEqual(self.cliente.post(f"/api/cotizaciones/{nueva}/rechazar/").status_code, 200)
        self.assertEqual(Cotizacion.objects.get(pk=nueva).estado, Cotizacion.Estado.RECHAZADA)
        self.solicitud.refresh_from_db()
        self.assertEqual(self.solicitud.estado, SolicitudCotizacion.Estado.RECHAZADA)
        self.assertEqual(self.admin.post(self.url, self.datos, format="json").status_code, 409)

    def test_pedido_requiere_aceptacion_y_avanza_hasta_instalacion(self):
        cotizacion_id = self.cotizar()
        datos = {"cotizacion_id": cotizacion_id, "anticipo": "40.00", "fecha_entrega_estimada": self.fecha_entrega}
        self.assertEqual(self.admin.post("/api/pedidos/", datos, format="json").status_code, 409)
        url_aceptar = f"/api/cotizaciones/{cotizacion_id}/aceptar/"
        self.assertEqual(self.otro.post(url_aceptar).status_code, 404)
        self.assertEqual(self.cliente.post(url_aceptar).status_code, 200)
        self.assertEqual(self.cliente.post("/api/pedidos/", datos, format="json").status_code, 403)
        self.assertEqual(self.admin.post("/api/pedidos/", {**datos, "anticipo": "151.00"}, format="json").status_code, 400)
        respuesta = self.admin.post("/api/pedidos/", datos, format="json")
        self.assertEqual(respuesta.status_code, 201, respuesta.data)
        pedido_id = respuesta.data["id"]
        self.assertEqual(respuesta.data["monto"], "150.00")
        self.assertEqual(self.admin.post("/api/pedidos/", datos, format="json").status_code, 200)
        self.assertEqual(Pedido.objects.count(), 1)
        ruta = f"/api/pedidos/{pedido_id}/"
        accion = ruta + "cambiar-estado/"
        self.assertEqual(self.otro.get(ruta).status_code, 404)
        self.assertEqual(self.cliente.post(accion, {"estado": "en_fabricacion"}).status_code, 403)
        self.assertEqual(self.admin.post(accion, {"estado": "instalado"}).status_code, 409)
        for estado in ("en_fabricacion", "listo_para_entrega", "instalado", "instalado"):
            self.assertEqual(self.admin.post(accion, {"estado": estado}).status_code, 200)
        self.assertEqual(self.cliente.get(ruta).data["anticipo"], "40.00")
        historial = self.cliente.get("/api/pedidos/", {"producto_id": self.producto.pk, "estado": "instalado"})
        self.assertEqual([fila["id"] for fila in historial.data], [pedido_id])
        self.assertEqual(self.personal.get(ruta).status_code, 404)
        self.personal.usuario.user_permissions.add(
            Permission.objects.get(content_type__app_label="pedidos", codename="view_pedido"),
        )
        self.personal.force_authenticate(Usuario.objects.get(pk=self.personal.usuario.pk))
        self.assertEqual(self.personal.get(ruta).status_code, 200)
        avisos = self.cliente.get("/api/notificaciones/?entidad=pedido").data
        self.assertEqual(len(avisos), 4)
        self.assertEqual(Notificacion.objects.filter(entidad="pedido", id_entidad=pedido_id).count(), 4)
        self.assertEqual(self.otro.get("/api/notificaciones/").data, [])
        resumen = self.admin.get("/api/administracion/resumen/").data
        self.assertEqual(resumen["pedidos"]["por_estado"]["instalado"], 1)
        self.assertEqual(resumen["cotizaciones"]["por_estado"]["aceptada"], 1)
        manana = (timezone.now().date() + timedelta(days=2)).isoformat()
        vacio = self.admin.get("/api/administracion/resumen/", {"desde": manana}).data
        self.assertEqual(vacio["pedidos"]["total"], 0)
        self.assertEqual(self.cliente.get("/api/administracion/resumen/").status_code, 403)
