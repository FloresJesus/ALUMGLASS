from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError
from django.test import TestCase
from django.urls import reverse

from .models import Cliente, Rol

Usuario = get_user_model()


class RolTests(TestCase):
    def test_la_migracion_crea_los_tres_roles(self) -> None:
        nombres = set(Rol.objects.values_list("nombre", flat=True))
        self.assertEqual(nombres, {Rol.CLIENTE, Rol.ADMINISTRADOR, Rol.PERSONAL})

    def test_nombre_de_rol_es_unico(self) -> None:
        with self.assertRaises(IntegrityError):
            Rol.objects.create(nombre=Rol.CLIENTE)


class UsuarioManagerTests(TestCase):
    def setUp(self) -> None:
        self.rol_cliente = Rol.objects.get(nombre=Rol.CLIENTE)

    def test_create_user_usa_el_correo_y_guarda_la_contrasena_con_hash(self) -> None:
        usuario = Usuario.objects.create_user(
            email="ana@EJEMPLO.com", password="clave-segura-123", nombre="Ana", rol=self.rol_cliente
        )
        self.assertEqual(usuario.email, "ana@ejemplo.com")  # dominio normalizado
        self.assertNotEqual(usuario.password, "clave-segura-123")
        self.assertTrue(usuario.check_password("clave-segura-123"))
        self.assertFalse(usuario.is_staff)
        self.assertFalse(usuario.is_superuser)

    def test_create_user_sin_correo_falla(self) -> None:
        with self.assertRaises(ValueError):
            Usuario.objects.create_user(email="", password="x", nombre="Ana", rol=self.rol_cliente)

    def test_correo_repetido_falla(self) -> None:
        Usuario.objects.create_user(email="ana@ejemplo.com", nombre="Ana", rol=self.rol_cliente)
        with self.assertRaises(IntegrityError), transaction.atomic():
            Usuario.objects.create_user(email="ana@ejemplo.com", nombre="Otra", rol=self.rol_cliente)

    def test_create_superuser_asigna_rol_administrador(self) -> None:
        admin = Usuario.objects.create_superuser(
            email="admin@ejemplo.com", password="clave-segura-123", nombre="Admin"
        )
        self.assertEqual(admin.rol.nombre, Rol.ADMINISTRADOR)
        self.assertTrue(admin.is_staff)
        self.assertTrue(admin.is_superuser)

    def test_create_superuser_con_is_staff_false_falla(self) -> None:
        with self.assertRaises(ValueError):
            Usuario.objects.create_superuser(
                email="admin@ejemplo.com", password="x", nombre="Admin", is_staff=False
            )

    def test_no_se_puede_borrar_un_rol_con_usuarios(self) -> None:
        Usuario.objects.create_user(email="ana@ejemplo.com", nombre="Ana", rol=self.rol_cliente)
        with self.assertRaises(ProtectedError):
            self.rol_cliente.delete()


class ClienteTests(TestCase):
    def test_cliente_usa_el_id_del_usuario_como_clave(self) -> None:
        usuario = Usuario.objects.create_user(
            email="ana@ejemplo.com", nombre="Ana", rol=Rol.objects.get(nombre=Rol.CLIENTE)
        )
        cliente = Cliente.objects.create(usuario=usuario, direccion="Calle 1")
        self.assertEqual(cliente.pk, usuario.pk)
        self.assertEqual(usuario.cliente, cliente)


class UsuarioAdminTests(TestCase):
    def setUp(self) -> None:
        admin = Usuario.objects.create_superuser(
            email="admin@ejemplo.com", password="clave-segura-123", nombre="Admin"
        )
        self.client.force_login(admin)

    def test_paginas_del_admin_cargan(self) -> None:
        for nombre_url in [
            "admin:usuarios_usuario_changelist",
            "admin:usuarios_usuario_add",
            "admin:usuarios_rol_changelist",
            "admin:usuarios_cliente_changelist",
        ]:
            with self.subTest(url=nombre_url):
                respuesta = self.client.get(reverse(nombre_url))
                self.assertEqual(respuesta.status_code, 200)

    def test_crear_usuario_desde_el_admin(self) -> None:
        respuesta = self.client.post(
            reverse("admin:usuarios_usuario_add"),
            {
                "email": "personal@ejemplo.com",
                "nombre": "Pedro",
                "telefono": "70000000",
                "rol": Rol.objects.get(nombre=Rol.PERSONAL).pk,
                "usable_password": "true",
                "password1": "clave-segura-123",
                "password2": "clave-segura-123",
            },
        )
        self.assertEqual(respuesta.status_code, 302)
        self.assertTrue(Usuario.objects.filter(email="personal@ejemplo.com").exists())
