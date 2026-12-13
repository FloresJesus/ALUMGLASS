from django.contrib import admin

from .models import Categoria, FotografiaProducto, OpcionPersonalizacion, Producto


@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ["nombre", "requiere_visita"]
    list_filter = ["requiere_visita"]


class FotografiaProductoInline(admin.TabularInline):
    model = FotografiaProducto
    extra = 0


class OpcionPersonalizacionInline(admin.TabularInline):
    model = OpcionPersonalizacion
    extra = 1


@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):
    list_display = ["nombre", "categoria", "precio_referencial", "activo"]
    list_filter = ["categoria", "activo"]
    search_fields = ["nombre"]
    list_select_related = ["categoria"]
    inlines = [FotografiaProductoInline, OpcionPersonalizacionInline]
