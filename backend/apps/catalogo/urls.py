from django.urls import path

from . import views

app_name = "catalogo"

urlpatterns = [
    path("categorias/", views.CategoriasView.as_view(), name="categorias"),
    path("categorias/<int:pk>/", views.CategoriaView.as_view(), name="categoria"),
    path("productos/", views.ProductosView.as_view(), name="productos"),
    path("productos/<int:pk>/", views.ProductoView.as_view(), name="producto"),
    path("productos/<int:pk>/estimar-precio/", views.EstimarPrecioView.as_view(), name="estimar-precio"),
    path("productos/<int:pk>/fotos/", views.FotografiasView.as_view(), name="fotografias"),
    path("productos/<int:pk>/fotos/<int:foto_id>/", views.FotografiaView.as_view(), name="fotografia"),
    path("productos/<int:pk>/opciones/", views.OpcionesView.as_view(), name="opciones"),
    path("productos/<int:pk>/opciones/<int:opcion_id>/", views.OpcionView.as_view(), name="opcion"),
    path("favoritos/", views.FavoritosView.as_view(), name="favoritos"),
    path("favoritos/<int:producto_id>/", views.FavoritoView.as_view(), name="favorito"),
]
