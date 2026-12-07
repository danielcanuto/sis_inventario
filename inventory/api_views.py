from django.db import models
from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.pagination import PageNumberPagination
from .models import Document, DocumentSpecies, Authority, ProducingUnit
from .permissions import (
    AuthorityPermission,
    DocumentPermission,
    IsArchiveStaffOrReadOnly,
    IsSpeciesManagerOrReadOnly,
)
from .serializers import (
    AuthoritySerializer,
    DocumentSerializer,
    DocumentSpeciesSerializer,
    ProducingUnitSerializer,
)


class StandardResultsSetPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100


class DocumentSpeciesViewSet(viewsets.ModelViewSet):
    """
    API endpoint para CRUD completo das espécies e seus campos dinâmicos.
    """
    permission_classes = [IsSpeciesManagerOrReadOnly]
    queryset = DocumentSpecies.objects.prefetch_related('fields').all()
    serializer_class = DocumentSpeciesSerializer


class ProducingUnitViewSet(viewsets.ModelViewSet):
    """
    API endpoint para Unidades Produtoras.
    Permite criação inline e rápida pela equipe do arquivo no frontend.
    """
    permission_classes = [IsArchiveStaffOrReadOnly]
    queryset = ProducingUnit.objects.all()
    serializer_class = ProducingUnitSerializer


class AuthorityViewSet(viewsets.ModelViewSet):
    """
    API endpoint para Atores/Autoridades.
    """
    permission_classes = [AuthorityPermission]
    queryset = Authority.objects.prefetch_related('roles__profile').all()
    serializer_class = AuthoritySerializer


class DocumentViewSet(viewsets.ModelViewSet):
    """
    API endpoint principal para o CRUD de Inventário.
    Suporta paginação server-side padrão de 20 resultados por vez.
    """
    permission_classes = [DocumentPermission]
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

    def _validate_document_workflow_and_security(self, serializer, instance=None):
        user = self.request.user
        if user.is_superuser:
            return

        data = serializer.validated_data
        target_status = data.get(
            'workflow_status',
            instance.workflow_status if instance else 'RASCUNHO',
        )
        target_access = data.get(
            'access_level',
            instance.access_level if instance else 'OSTENSIVO',
        )

        # Apenas Homologador pode homologar ou alterar documentos já homologados
        if target_status == 'HOMOLOGADO' and not user.has_perm('inventory.can_homologate_document'):
            raise PermissionDenied("Apenas o perfil Homologador pode homologar documentos.")

        if instance is not None and instance.workflow_status == 'HOMOLOGADO':
            if not user.has_perm('inventory.can_homologate_document'):
                raise PermissionDenied("Documentos já homologados só podem ser alterados pelo Homologador.")

        # Apenas Homologador pode definir ou alterar grau de sigilo para RESTRITO
        if instance is None:
            if target_access == 'RESTRITO' and not user.has_perm('inventory.can_change_access_level'):
                raise PermissionDenied("Apenas o perfil Homologador pode classificar documentos como RESTRITO.")
        elif 'access_level' in data and data['access_level'] != instance.access_level:
            if not user.has_perm('inventory.can_change_access_level'):
                raise PermissionDenied("Apenas o perfil Homologador pode alterar o grau de sigilo.")

    def perform_create(self, serializer):
        self._validate_document_workflow_and_security(serializer, instance=None)
        serializer.save()

    def perform_update(self, serializer):
        self._validate_document_workflow_and_security(serializer, instance=serializer.instance)
        serializer.save()

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        # Controle Rígido de Segurança Mandatória (Server-side)
        # Público anônimo e Pesquisadores externos veem apenas OSTENSIVO + HOMOLOGADO
        if not user.is_authenticated or not user.is_archive_staff:
            queryset = queryset.filter(
                access_level='OSTENSIVO',
                workflow_status='HOMOLOGADO',
            )
        else:
            access_level = self.request.query_params.get('access_level', None)
            if access_level:
                queryset = queryset.filter(access_level=access_level)

            workflow_status = self.request.query_params.get('workflow_status', None)
            if workflow_status:
                queryset = queryset.filter(workflow_status=workflow_status)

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
