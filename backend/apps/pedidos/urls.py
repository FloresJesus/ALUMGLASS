from django.urls import path

from . import views

app_name = "pedidos"

urlpatterns = [
    path("pedidos/", views.PedidosView.as_view(), name="pedidos"),
    path("pedidos/<int:pk>/", views.PedidoView.as_view(), name="pedido"),
    path("pedidos/<int:pk>/cambiar-estado/", views.EstadoPedidoView.as_view(), name="cambiar-estado"),
    path("administracion/resumen/", views.ResumenView.as_view(), name="resumen"),
]
