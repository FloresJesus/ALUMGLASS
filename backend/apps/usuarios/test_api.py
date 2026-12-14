from django.contrib.auth.models import Group, Permission
from django.contrib.sessions.models import Session
from django.test import TestCase
from rest_framework.test import APIClient

from apps.notificaciones.models import Notificacion

from .models import Rol, Usuario


class AutenticacionTests(TestCase):
    datos = {
        "nombre": "Lucía",
        "apellido": "Flores",
        "email": "LUCIA@example.org",
        "telefono": "70000123",
        "direccion": "Av. Bolívar",
        "password": "Violeta!ventana2026",
    }

    def test_registro_y_sesion_con_csrf(self):
        api = APIClient(enforce_csrf_checks=True)
        self.assertEqual(api.post("/api/auth/registro/", self.datos, format="json").status_code, 403)
        origen = {"HTTP_ORIGIN": "http://localhost:3000"}
        csrf = api.get("/api/auth/csrf/", **origen).json()["csrf_token"]
        respuesta = api.post(
            "/api/auth/registro/", {**self.datos, "rol": Rol.ADMINISTRADOR},
            format="json", HTTP_X_CSRFTOKEN=csrf, **origen,
        )
        self.assertEqual(respuesta.status_code, 201, respuesta.data)
        self.assertEqual(respuesta.data["grupos"], [Rol.CLIENTE])
        usuario = Usuario.objects.get(email="lucia@example.org")
        self.assertEqual(usuario.cliente.direccion, self.datos["direccion"])
        self.assertTrue(usuario.check_password(self.datos["password"]))
        duplicado = api.post("/api/auth/registro/", self.datos, format="json", HTTP_X_CSRFTOKEN=csrf, **origen)
        self.assertEqual(duplicado.status_code, 400)

        credenciales = {"email": self.datos["email"], "password": self.datos["password"]}
        self.assertEqual(api.post("/api/auth/login/", credenciales, format="json").status_code, 403)
        respuesta = api.post("/api/auth/login/", credenciales, format="json", HTTP_X_CSRFTOKEN=csrf, **origen)
        self.assertEqual(respuesta.status_code, 200, respuesta.data)
        self.assertEqual(api.get("/api/auth/me/").data["id"], usuario.pk)
        csrf = respuesta.data["csrf_token"]
        self.assertEqual(api.post("/api/auth/logout/", HTTP_X_CSRFTOKEN=csrf, **origen).status_code, 204)
        self.assertEqual(api.get("/api/auth/me/").status_code, 403)

    def test_administrador_gestiona_personal_e_invalida_sesion(self):
        admin = Usuario.objects.create_user("responsable", email="admin@example.org")
        admin.groups.add(Group.objects.get(name=Rol.ADMINISTRADOR))
        self.client.force_login(admin)
        datos = {**self.datos, "rol": Rol.PERSONAL}
        permiso = Permission.objects.get(content_type__app_label="catalogo", codename="view_producto")
        permisos = self.client.get("/api/administracion/permisos/").json()
        self.assertIn(permiso.pk, [fila["id"] for fila in permisos])
        self.assertNotIn("usuarios", [fila["modulo"] for fila in permisos])
        respuesta = self.client.post(
            "/api/administracion/usuarios/", {**datos, "permisos": [permiso.pk]}, content_type="application/json"
        )
        self.assertEqual(respuesta.status_code, 201, respuesta.json())
        usuario = Usuario.objects.get(pk=respuesta.json()["id"])
        self.assertEqual(list(usuario.user_permissions.all()), [permiso])

        personal = APIClient()
        personal.force_login(usuario)
        sesion = personal.session.session_key
        self.assertEqual(personal.get("/api/administracion/usuarios/").status_code, 403)
        encontrados = self.client.get(
            "/api/administracion/usuarios/", {"nombre": "Lucía Flores", "rol": Rol.PERSONAL}
        ).json()
        self.assertEqual([fila["id"] for fila in encontrados], [usuario.pk])
        url = f"/api/administracion/usuarios/{usuario.pk}/"
        bloqueo = self.client.patch(url, {"activo": False}, content_type="application/json")
        self.assertEqual(bloqueo.status_code, 200, bloqueo.json())
        self.assertFalse(Session.objects.filter(session_key=sesion).exists())
        self.assertTrue(Notificacion.objects.filter(usuario=usuario, entidad="cuenta").exists())
        self.assertEqual(personal.get("/api/auth/me/").status_code, 403)
        ascenso = self.client.patch(url, {"rol": Rol.ADMINISTRADOR}, content_type="application/json")
        self.assertEqual(ascenso.status_code, 400)
