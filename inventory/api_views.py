from django.db import models
from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAuthenticatedOrReadOnly, BasePermission, SAFE_METHODS
from rest_framework.pagination import PageNumberPagination
from .models import Document, DocumentSpecies, Authority, ProducingUnit
from .serializers import DocumentSerializer, DocumentSpeciesSerializer, AuthoritySerializer, ProducingUnitSerializer

class IsStaffOrReadOnly(BasePermission):
    """
    Permite leitura pública, mas escrita apenas para usuários autenticados da equipe (is_staff).
    """
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)

class StandardResultsSetPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100

class DocumentSpeciesViewSet(viewsets.ModelViewSet):
    """
    API endpoint para CRUD completo das espécies e seus campos dinâmicos.
    """
    permission_classes = [IsStaffOrReadOnly]
    queryset = DocumentSpecies.objects.prefetch_related('fields').all()
    serializer_class = DocumentSpeciesSerializer

class ProducingUnitViewSet(viewsets.ModelViewSet):
    """
    API endpoint para Unidades Produtoras.
    Permite criação inline e rápida no frontend.
    """
    permission_classes = [IsAuthenticatedOrReadOnly]
    queryset = ProducingUnit.objects.all()
    serializer_class = ProducingUnitSerializer

class AuthorityViewSet(viewsets.ModelViewSet):
    """
    API endpoint para Atores/Autoridades.
    """
    queryset = Authority.objects.prefetch_related('roles__profile').all()
    serializer_class = AuthoritySerializer

class DocumentViewSet(viewsets.ModelViewSet):
    """
    API endpoint principal para o CRUD de Inventário.
    Suporta paginação server-side padrão de 20 resultados por vez.
    """
    permission_classes = [IsAuthenticatedOrReadOnly]
    queryset = Document.objects.select_related(
        'species',
        'producing_unit',
        'conservation_state',
        'box'
    ).prefetch_related(
        'species__fields',
        'authorities',
        'authorities__roles',
        'authorities__roles__profile'
    ).all()
    serializer_class = DocumentSerializer
    pagination_class = StandardResultsSetPagination

    def get_queryset(self):
        queryset = super().get_queryset()
        
        # Controle Rígido de Segurança Mandatória (Server-side)
        if not self.request.user.is_authenticated:
            queryset = queryset.filter(access_level='OSTENSIVO')
        else:
            # Usuários autenticados podem filtrar explicitamente por nível de acesso
            access_level = self.request.query_params.get('access_level', None)
            if access_level:
                queryset = queryset.filter(access_level=access_level)
        
        # Filtros Server-side dinâmicos para suportar alta volumetria de dados
        search = self.request.query_params.get('search', None)
        species = self.request.query_params.get('species', None)
        tipo_ato = self.request.query_params.get('specific_metadata__tipo_ato', None)
        
        if search:
            queryset = queryset.filter(
                models.Q(identifier__icontains=search) | 
                models.Q(title_or_subject__icontains=search)
            )
            
        if species:
            queryset = queryset.filter(species_id=species)
            
        if tipo_ato:
            queryset = queryset.filter(specific_metadata__tipo_ato__icontains=tipo_ato)
            
        return queryset
