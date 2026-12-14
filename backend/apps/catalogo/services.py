from rest_framework.exceptions import ValidationError


def seleccionar_opciones(producto, ids):
    opciones = list(producto.opciones.filter(pk__in=ids, activo=True))
    if len(opciones) != len(ids):
        raise ValidationError("Cada opción debe estar activa, pertenecer al producto y aparecer una vez.")
    if len({opcion.tipo for opcion in opciones}) != len(opciones):
        raise ValidationError("Elige una sola opción por tipo.")
    return opciones


def calcular_precio_estimado(producto, opciones):
    # El catálogo todavía no define recargos por opción.
    return producto.precio_referencial
