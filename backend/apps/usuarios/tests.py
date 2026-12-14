from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.db import IntegrityError, transaction
from django.test import TestCase
from django.urls import reverse

from .models import Cliente, Rol

Usuario = get_user_model()


class RolTests(TestCase):
    def test_la_migracion_crea_los_tres_roles(self) -> None:
        nombres = set(Group.objects.values_list("name", flat=True))
        self.assertEqual(nombres, {Rol.CLIENTE, Rol.ADMINISTRADOR, Rol.PERSONAL})

    def test_nombre_de_rol_es_unico(self) -> None:
        with self.assertRaises(IntegrityError), transaction.atomic():
            Group.objects.create(name=Rol.CLIENTE)


class UsuarioManagerTests(TestCase):
    def test_create_user_usa_el_correo_y_guarda_la_contrasena_con_hash(self) -> None:
        usuario = Usuario.objects.create_user(
            username="ana", email="ana@EJEMPLO.com", password="clave-segura-123", first_name="Ana"
        )
        self.assertEqual(usuario.email, "ana@ejemplo.com")  # dominio normalizado
        self.assertNotEqual(usuario.password, "clave-segura-123")
        self.assertTrue(usuario.check_password("clave-segura-123"))
        self.assertFalse(usuario.is_staff)
        self.assertFalse(usuario.is_superuser)

    def test_create_user_sin_correo_falla(self) -> None:
        with self.assertRaises(ValueError):
            Usuario.objects.create_user(username="ana", email="", password="x", first_name="Ana")

    def test_correo_repetido_falla(self) -> None:
        Usuario.objects.create_user(username="ana", email="ana@ejemplo.com", first_name="Ana")
        with self.assertRaises(IntegrityError), transaction.atomic():
            Usuario.objects.create_user(username="otra", email="ana@ejemplo.com", first_name="Otra")

    def test_create_superuser_asigna_rol_administrador(self) -> None:
        admin = Usuario.objects.create_superuser(
            username="admin", email="admin@ejemplo.com", password="clave-segura-123", first_name="Admin"
        )
        self.assertTrue(admin.groups.filter(name=Rol.ADMINISTRADOR).exists())
        self.assertTrue(admin.is_staff)
        self.assertTrue(admin.is_superuser)

    def test_create_superuser_con_is_staff_false_falla(self) -> None:
        with self.assertRaises(ValueError):
            Usuario.objects.create_superuser(
                username="admin", email="admin@ejemplo.com", password="x", first_name="Admin", is_staff=False
            )

    def test_quitar_grupo_conserva_la_cuenta(self) -> None:
        usuario = Usuario.objects.create_user(username="ana", email="ana@ejemplo.com", first_name="Ana")
        grupo = Group.objects.get(name=Rol.CLIENTE)
        usuario.groups.add(grupo)
        usuario.groups.remove(grupo)
        self.assertFalse(usuario.groups.exists())
        self.assertTrue(Usuario.objects.filter(pk=usuario.pk).exists())


class ClienteTests(TestCase):
    def test_cliente_usa_el_id_del_usuario_como_clave(self) -> None:
        usuario = Usuario.objects.create_user(
            username="ana", email="ana@ejemplo.com", first_name="Ana"
        )
        cliente = Cliente.objects.create(usuario=usuario, direccion="Calle 1")
        self.assertEqual(cliente.pk, usuario.pk)
        self.assertEqual(usuario.cliente, cliente)


class UsuarioAdminTests(TestCase):
    def setUp(self) -> None:
        admin = Usuario.objects.create_superuser(
            username="admin", email="admin@ejemplo.com", password="clave-segura-123", first_name="Admin"
        )
        self.client.force_login(admin)

    def test_paginas_del_admin_cargan(self) -> None:
        for nombre_url in [
            "admin:usuarios_usuario_changelist",
            "admin:usuarios_usuario_add",
            "admin:auth_group_changelist",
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
                "username": "pedro",
                "first_name": "Pedro",
                "last_name": "Pérez",
                "telefono": "70000000",
                "usable_password": "true",
                "password1": "clave-segura-123",
                "password2": "clave-segura-123",
            },
        )
        self.assertEqual(respuesta.status_code, 302)
        self.assertTrue(Usuario.objects.filter(email="personal@ejemplo.com").exists())
