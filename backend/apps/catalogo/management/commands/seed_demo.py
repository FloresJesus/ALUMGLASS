"""Datos iniciales de demostración para AlumGlass.

Uso:
    docker compose exec backend python manage.py seed_demo

Es idempotente: actualiza catálogo y configuración, y solo crea solicitudes
de ejemplo si la base de datos todavía no tiene solicitudes.
"""

from datetime import date, time, timedelta
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.contrib.auth.models import Group
from django.core.files import File
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from apps.catalogo.models import Categoria, Favorito, FotografiaProducto, OpcionPersonalizacion, Producto
from apps.cotizaciones.models import Cotizacion, Mensaje
from apps.cotizaciones.services import enviar_cotizacion, responder_cotizacion
from apps.pedidos.models import Pedido
from apps.pedidos.services import cambiar_estado_pedido, registrar_pedido
from apps.solicitudes.models import SolicitudCotizacion
from apps.solicitudes.services import registrar_solicitud
from apps.usuarios.models import Cliente, Rol, Usuario
from apps.usuarios.services import crear_cuenta
from apps.visitas import agenda
from apps.visitas.models import ConfiguracionVisitas, VisitaTecnica
from apps.visitas.services import confirmar, registrar_medidas

PASSWORD_DEMO = "demo1234"

CATEGORIAS = [
    ("Ventanas", True, "categoria-ventanas.jpg"),
    ("Puertas", True, "categoria-puertas.jpg"),
    ("Mostradores", False, "categoria-mostradores.jpg"),
    ("Expositores", False, "categoria-expositores.jpg"),
    ("Muebles", False, "categoria-muebles.jpg"),
]

PRODUCTOS = [
    {
        "nombre": "Ventana corrediza Serie 20",
        "categoria": "Ventanas",
        "precio": "890.00",
        "descripcion": "Ventana corrediza de dos hojas con perfilería Serie 20, rodamientos de acero y sellos de felpa. Máxima entrada de luz con un deslizamiento suave y silencioso.",
        "colores": ["Blanco", "Negro mate", "Grafito", "Natural", "Bronce"],
        "vidrios": ["Claro", "Templado", "Laminado", "Reflectivo"],
        "extras": [("hojas", ["2", "3", "4"])],
    },
    {
        "nombre": "Ventana oscilobatiente Eurovent",
        "categoria": "Ventanas",
        "precio": "1240.00",
        "descripcion": "Sistema oscilobatiente que permite abrir la hoja por completo o inclinarla para ventilar sin corrientes. Ideal para climas fríos y edificios en altura.",
        "colores": ["Blanco", "Negro mate", "Grafito", "Champaña"],
        "vidrios": ["Claro", "Templado", "Laminado", "Esmerilado"],
        "extras": [("hojas", ["1", "2"])],
    },
    {
        "nombre": "Ventana fija panorámica",
        "categoria": "Ventanas",
        "precio": "690.00",
        "descripcion": "Paño fijo de gran formato pensado para vistas amplias. Perfilería reforzada y vidrio de seguridad según la exposición solar.",
        "colores": ["Negro mate", "Grafito", "Natural"],
        "vidrios": ["Claro", "Templado", "Laminado", "Reflectivo"],
        "extras": [],
    },
    {
        "nombre": "Puerta batiente de vidrio templado",
        "categoria": "Puertas",
        "precio": "1560.00",
        "descripcion": "Puerta de vidrio templado con herrajes de acero inoxidable y cierre hidráulico. Entradas con presencia y seguridad.",
        "colores": ["Negro mate", "Grafito", "Natural", "Bronce"],
        "vidrios": ["Templado", "Laminado", "Claro"],
        "extras": [("cerradura", ["Seguridad", "Estándar"])],
    },
    {
        "nombre": "Puerta corrediza de aluminio",
        "categoria": "Puertas",
        "precio": "1320.00",
        "descripcion": "Dos o tres hojas con riel superior y rodamientos de calidad. Ahorra espacio sin perder luz natural.",
        "colores": ["Blanco", "Negro mate", "Grafito", "Natural"],
        "vidrios": ["Claro", "Templado", "Laminado"],
        "extras": [("hojas", ["2", "3"])],
    },
    {
        "nombre": "Puerta de baño esmerilada",
        "categoria": "Puertas",
        "precio": "840.00",
        "descripcion": "Puerta abatible con vidrio esmerilado y cerradura para baño. Privacidad con un acabado limpio y resistente a la humedad.",
        "colores": ["Blanco", "Natural", "Grafito"],
        "vidrios": ["Esmerilado", "Templado"],
        "extras": [("cerradura", ["Baño", "Seguridad"])],
    },
    {
        "nombre": "Mostrador recepción Línea Norte",
        "categoria": "Mostradores",
        "precio": "2480.00",
        "descripcion": "Mostrador de recepción con frente de vidrio, estructura de aluminio y superficie de trabajo resistente. La primera impresión de tu negocio.",
        "colores": ["Negro mate", "Grafito", "Blanco", "Champaña"],
        "vidrios": ["Claro", "Templado"],
        "extras": [("repisas", ["2", "3", "4"])],
    },
    {
        "nombre": "Mostrador vitrina con iluminación",
        "categoria": "Mostradores",
        "precio": "3150.00",
        "descripcion": "Vitrina de exhibición con repisas internas e iluminación LED. Exhibe y atiende en un solo mueble.",
        "colores": ["Negro mate", "Grafito", "Champaña"],
        "vidrios": ["Templado", "Claro"],
        "extras": [("repisas", ["2", "3", "4"])],
    },
    {
        "nombre": "Expositor vertical 4 repisas",
        "categoria": "Expositores",
        "precio": "1980.00",
        "descripcion": "Expositor vertical con puertas corredizas de vidrio, repisas regulables e iluminación. Ordena y destaca tu mercadería.",
        "colores": ["Blanco", "Negro mate", "Grafito", "Natural"],
        "vidrios": ["Claro", "Templado"],
        "extras": [("repisas", ["4", "5"]), ("cerradura", ["Con cerradura", "Sin cerradura"])],
    },
    {
        "nombre": "Vitrina de mesa",
        "categoria": "Expositores",
        "precio": "1140.00",
        "descripcion": "Vitrina compacta para mostrador con vidrio templado y base de aluminio. Pequeña, luminosa y segura.",
        "colores": ["Natural", "Negro mate", "Champaña"],
        "vidrios": ["Claro", "Templado", "Laminado"],
        "extras": [("repisas", ["1", "2"])],
    },
    {
        "nombre": "Mueble de baño suspendido",
        "categoria": "Muebles",
        "precio": "1390.00",
        "descripcion": "Mueble suspendido con puertas de aluminio y vidrio esmerilado. Aluminio que resiste la humedad.",
        "colores": ["Blanco", "Natural", "Negro mate", "Grafito"],
        "vidrios": ["Claro", "Esmerilado"],
        "extras": [("repisas", ["1", "2"])],
    },
    {
        "nombre": "Alacena de aluminio y vidrio",
        "categoria": "Muebles",
        "precio": "2070.00",
        "descripcion": "Alacena de pared con repisas y puertas de vidrio esmerilado. Cocina ordenada, estilo industrial.",
        "colores": ["Negro mate", "Grafito", "Natural", "Champaña"],
        "vidrios": ["Esmerilado", "Claro", "Templado"],
        "extras": [("repisas", ["3", "4"])],
    },
]

CLIENTES = [
    ("María", "Fernández", "maria@gmail.com", "71234567", "Av. América Oeste #245, Cochabamba"),
    ("Carlos", "Méndez", "carlos@gmail.com", "72311884", "Calle Colombia #155, Cochabamba"),
    ("Lucía", "Rojas", "lucia@gmail.com", "70755221", "Av. Villazón #1040, Cochabamba"),
    ("Jorge", "Tapia", "jorge@gmail.com", "76490210", "Plaza 14 de Septiembre #12, Cochabamba"),
]

PERSONAL = [
    ("Ramiro", "Quispe", "ramiro@alumglass.bo", "70000001"),
    ("Andrea", "Soliz", "andrea@alumglass.bo", "70000002"),
    ("Luis", "Mamani", "luis@alumglass.bo", "70000003"),
    ("Jhoana", "Rojas", "jhoana@alumglass.bo", "70000004"),
]


class Command(BaseCommand):
    help = "Carga el catálogo, usuarios y solicitudes de ejemplo."

    @transaction.atomic
    def handle(self, *args, **options):
        self.configurar_visitas()
        usuarios = self.crear_usuarios()
        categorias = self.crear_categorias()
        productos = self.crear_catalogo(categorias)
        if not SolicitudCotizacion.objects.exists():
            self.crear_solicitudes(usuarios, productos)
        self.stdout.write(self.style.SUCCESS("Datos de demostración cargados."))

    def configurar_visitas(self):
        turnos = {
            "lunes": ["08:30", "10:00", "11:30", "15:00", "16:30"],
            "martes": ["08:30", "10:00", "11:30", "15:00", "16:30"],
            "miercoles": ["08:30", "10:00", "11:30", "15:00", "16:30"],
            "jueves": ["08:30", "10:00", "11:30", "15:00", "16:30"],
            "viernes": ["08:30", "10:00", "11:30", "15:00", "16:30"],
            "sabado": ["08:30", "10:00", "11:30"],
            "domingo": [],
        }
        ConfiguracionVisitas.objects.update_or_create(
            pk=1,
            defaults={"anticipacion_minima_horas": 24, "turnos_por_dia": turnos},
        )

    def crear_usuarios(self):
        admin = Usuario.objects.filter(email="admin@gmail.com").first()
        if not admin:
            admin = Usuario.objects.create_superuser(
                username="admin",
                email="admin@gmail.com",
                password="admin123",
                first_name="Propietario",
                last_name="AlumGlass",
                telefono="70000000",
            )
        personal = []
        for nombre, apellido, email, telefono in PERSONAL:
            usuario = Usuario.objects.filter(email=email).first()
            if not usuario:
                usuario = crear_cuenta(
                    grupo=Group.objects.get(name=Rol.PERSONAL),
                    first_name=nombre,
                    last_name=apellido,
                    email=email,
                    telefono=telefono,
                    password=PASSWORD_DEMO,
                )
            personal.append(usuario)

        clientes = []
        for nombre, apellido, email, telefono, direccion in CLIENTES:
            usuario = Usuario.objects.filter(email=email).first()
            if not usuario:
                usuario = crear_cuenta(
                    grupo=Group.objects.get(name=Rol.CLIENTE),
                    direccion=direccion,
                    first_name=nombre,
                    last_name=apellido,
                    email=email,
                    telefono=telefono,
                    password=PASSWORD_DEMO,
                )
            clientes.append(usuario)
        return {"admin": admin, "personal": personal, "clientes": clientes}

    def crear_categorias(self):
        categorias = {}
        for nombre, requiere_visita, _imagen in CATEGORIAS:
            categoria, _ = Categoria.objects.update_or_create(
                nombre=nombre, defaults={"requiere_visita": requiere_visita}
            )
            categorias[nombre] = categoria
        return categorias

    def crear_catalogo(self, categorias):
        productos = {}
        imagenes = {nombre: imagen for nombre, _rv, imagen in CATEGORIAS}
        for datos in PRODUCTOS:
            producto, _ = Producto.objects.update_or_create(
                nombre=datos["nombre"],
                defaults={
                    "categoria": categorias[datos["categoria"]],
                    "descripcion": datos["descripcion"],
                    "precio_referencial": Decimal(datos["precio"]),
                    "activo": True,
                },
            )
            self.crear_opciones(producto, "color", datos["colores"])
            self.crear_opciones(producto, "vidrio", datos["vidrios"])
            for tipo, valores in datos["extras"]:
                self.crear_opciones(producto, tipo, valores)
            self.crear_fotografia(producto, imagenes[datos["categoria"]])
            productos[datos["nombre"]] = producto
        return productos

    def crear_opciones(self, producto, tipo, valores):
        for indice, valor in enumerate(valores):
            OpcionPersonalizacion.objects.update_or_create(
                producto=producto,
                tipo=tipo,
                valor=valor,
                defaults={"por_defecto": indice == 0, "activo": True},
            )

    def crear_fotografia(self, producto, nombre_imagen):
        if producto.fotografias.exists():
            return
        ruta = Path(settings.BASE_DIR) / "seed_images" / nombre_imagen
        if not ruta.exists():
            return
        with ruta.open("rb") as archivo:
            FotografiaProducto.objects.create(
                producto=producto,
                archivo=File(archivo, name=nombre_imagen),
            )

    def opciones_por_defecto(self, producto):
        return list(producto.opciones.filter(por_defecto=True, activo=True).values_list("id", flat=True))

    def proximo_turno(self, dias_desde, horarios_preferidos):
        hoy = timezone.localdate()
        for desplazamiento in range(dias_desde, dias_desde + 21):
            fecha = hoy + timedelta(days=desplazamiento)
            disponibles = {hora.strftime("%H:%M") for hora in agenda.horarios_disponibles(fecha)}
            for preferido in horarios_preferidos:
                if preferido in disponibles:
                    return fecha, time.fromisoformat(preferido)
        raise CommandError("No hay turnos disponibles para las solicitudes de ejemplo.")

    def crear_solicitudes(self, usuarios, productos):
        admin = usuarios["admin"]
        personal = usuarios["personal"]
        maria, carlos, lucia, jorge = usuarios["clientes"]
        hoy = timezone.localdate()

        # 1. María: ventana que requiere visita técnica (pendiente de asignar).
        fecha, horario = self.proximo_turno(4, ["10:00", "11:30", "15:00"])
        ventana = productos["Ventana corrediza Serie 20"]
        registrar_solicitud(
            cliente=maria.cliente,
            producto_id=ventana.id,
            opciones_ids=self.opciones_por_defecto(ventana),
            direccion_obra="Av. América Oeste #245, Cochabamba",
            fecha=fecha,
            horario=horario,
        )

        # 2. María: mostrador con medidas propias y cotización enviada.
        mostrador = productos["Mostrador recepción Línea Norte"]
        solicitud_mostrador = registrar_solicitud(
            cliente=maria.cliente,
            producto_id=mostrador.id,
            opciones_ids=self.opciones_por_defecto(mostrador),
            ancho_cm=Decimal("180.00"),
            alto_cm=Decimal("110.00"),
            profundidad_cm=Decimal("60.00"),
        )
        cotizacion_mostrador, _ = enviar_cotizacion(
            solicitud_mostrador.id,
            admin,
            {
                "costo_final": Decimal("1950.00"),
                "precio_final": Decimal("2480.00"),
                "fecha_entrega_estimada": hoy + timedelta(days=21),
            },
        )
        Mensaje.objects.create(
            cotizacion=cotizacion_mostrador,
            autor=admin,
            texto="Incluye entrega e instalación en Cochabamba. El anticipo es del 50%.",
        )

        # 3. Carlos: puerta con visita realizada, cotización aceptada y pedido en fabricación.
        puerta = productos["Puerta batiente de vidrio templado"]
        fecha, horario = self.proximo_turno(5, ["11:30", "15:00", "10:00"])
        solicitud_puerta = registrar_solicitud(
            cliente=carlos.cliente,
            producto_id=puerta.id,
            opciones_ids=self.opciones_por_defecto(puerta),
            direccion_obra="Calle Colombia #155, Cochabamba",
            fecha=fecha,
            horario=horario,
        )
        visita_puerta = solicitud_puerta.visitas.first()
        confirmar(
            visita_puerta,
            fecha=fecha,
            horario=horario,
            tecnico_id=personal[0].id,
            ayudante_id=personal[1].id,
        )
        registrar_medidas(
            visita_puerta,
            personal[0],
            {
                "ancho_real_cm": Decimal("100.00"),
                "alto_real_cm": Decimal("210.00"),
                "observaciones": "Marco existente retirado; vano nivelado.",
            },
        )
        cotizacion_puerta, _ = enviar_cotizacion(
            solicitud_puerta.id,
            admin,
            {
                "costo_final": Decimal("1200.00"),
                "precio_final": Decimal("1560.00"),
                "fecha_entrega_estimada": hoy + timedelta(days=18),
            },
        )
        responder_cotizacion(cotizacion_puerta.id, carlos.cliente, Cotizacion.Estado.ACEPTADA)
        pedido, _ = registrar_pedido(
            cotizacion_id=cotizacion_puerta.id,
            anticipo=Decimal("780.00"),
            fecha_entrega_estimada=hoy + timedelta(days=18),
        )
        cambiar_estado_pedido(pedido.id, Pedido.Estado.EN_FABRICACION)

        # 4. Lucía: alacena cotizada y con cambios solicitados por la clienta.
        alacena = productos["Alacena de aluminio y vidrio"]
        solicitud_alacena = registrar_solicitud(
            cliente=lucia.cliente,
            producto_id=alacena.id,
            opciones_ids=self.opciones_por_defecto(alacena),
            ancho_cm=Decimal("150.00"),
            alto_cm=Decimal("210.00"),
            profundidad_cm=Decimal("40.00"),
        )
        cotizacion_alacena, _ = enviar_cotizacion(
            solicitud_alacena.id,
            admin,
            {
                "costo_final": Decimal("1600.00"),
                "precio_final": Decimal("2070.00"),
                "fecha_entrega_estimada": hoy + timedelta(days=25),
            },
        )
        responder_cotizacion(
            cotizacion_alacena.id,
            lucia.cliente,
            Cotizacion.Estado.CAMBIOS_SOLICITADOS,
            "¿Se puede cambiar el color a Blanco y agregar una repisa más?",
        )

        # 5. Jorge: expositor con medidas, pendiente de cotizar.
        expositor = productos["Expositor vertical 4 repisas"]
        registrar_solicitud(
            cliente=jorge.cliente,
            producto_id=expositor.id,
            opciones_ids=self.opciones_por_defecto(expositor),
            ancho_cm=Decimal("90.00"),
            alto_cm=Decimal("190.00"),
            profundidad_cm=Decimal("45.00"),
        )

        # Favoritos de ejemplo para María.
        for producto in (ventana, mostrador, expositor):
            Favorito.objects.get_or_create(cliente=maria.cliente, producto=producto)
