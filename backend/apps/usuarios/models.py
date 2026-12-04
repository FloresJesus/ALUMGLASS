from typing import Any

from django.contrib.auth.models import AbstractUser, Group, UserManager
from django.db import models


class Rol:
    CLIENTE = "Cliente"
    ADMINISTRADOR = "Administrador"
    PERSONAL = "Personal"


class UsuarioManager(UserManager):

    def create_user(
        self,
        username: str,
        email: str | None = None,
        password: str | None = None,
        **extra_fields: Any,
    ) -> "Usuario":
        if not email:
            raise ValueError("El correo es obligatorio")
        return super().create_user(username, email, password, **extra_fields)

    def create_superuser(
        self,
        username: str,
        email: str | None = None,
        password: str | None = None,
        **extra_fields: Any,
    ) -> "Usuario":
        if not email:
            raise ValueError("El correo es obligatorio")
        usuario = super().create_superuser(username, email, password, **extra_fields)
        usuario.groups.add(Group.objects.get(name=Rol.ADMINISTRADOR))
        return usuario


class Usuario(AbstractUser):
    username = models.CharField(
        max_length=30,
        unique=True,
        validators=[AbstractUser.username_validator],
        error_messages={"unique": "Ya existe un usuario con ese username."},
    )
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    email = models.EmailField(max_length=100, unique=True)
    telefono = models.CharField(max_length=10, blank=True)

    objects = UsuarioManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username", "first_name", "last_name"]

    def __str__(self) -> str:
        return f"{self.get_full_name() or self.username} <{self.email}>"


class Cliente(models.Model):
    usuario = models.OneToOneField(
        Usuario,
        on_delete=models.CASCADE,
        primary_key=True,
        related_name="cliente",
    )
    direccion = models.CharField(max_length=150)

    def __str__(self) -> str:
        return str(self.usuario)
