from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views
from . import api_views

app_name = 'inventory'

# --- API ROUTER ---
router = DefaultRouter()
router.register(r'documents', api_views.DocumentViewSet, basename='api-document')
router.register(r'species', api_views.DocumentSpeciesViewSet, basename='api-species')
router.register(r'authorities', api_views.AuthorityViewSet, basename='api-authority')
router.register(r'producing-units', api_views.ProducingUnitViewSet, basename='api-producing-unit')

urlpatterns = [
    # API Endpoints
    path('api/v1/', include(router.urls)),

    # O velho frontend monolítico (Descontinuado)
    path('', views.document_list, name='document_list'),
    path('create/', views.DocumentCreateView.as_view(), name='document_create'),
    path('<int:pk>/update/', views.DocumentUpdateView.as_view(), name='document_update'),
    path('<int:pk>/delete/', views.DocumentDeleteView.as_view(), name='document_delete'),
]
