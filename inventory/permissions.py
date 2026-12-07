from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsSpeciesManagerOrReadOnly(BasePermission):
    """
    Leitura pública; escrita apenas para Administradores (is_staff/is_superuser
    ou permissão explícita em DocumentSpecies).
    """

    PERM_MAP = {
        "POST": "inventory.add_documentspecies",
        "PUT": "inventory.change_documentspecies",
        "PATCH": "inventory.change_documentspecies",
        "DELETE": "inventory.delete_documentspecies",
    }

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser or user.is_staff:
            return True
        required_perm = self.PERM_MAP.get(request.method)
        return bool(required_perm and user.has_perm(required_perm))


class IsArchiveStaffOrReadOnly(BasePermission):
    """
    Leitura pública; escrita apenas para equipe interna do arquivo
    (Estagiário, Supervisor, Homologador, Administrador ou is_staff).
    """

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        return bool(user and user.is_authenticated and user.is_archive_staff)


class AuthorityPermission(BasePermission):
    """
    Leitura para usuários autenticados; escrita para equipe do arquivo
    com permissão correspondente em Authority.
    """

    PERM_MAP = {
        "POST": "inventory.add_authority",
        "PUT": "inventory.change_authority",
        "PATCH": "inventory.change_authority",
        "DELETE": "inventory.delete_authority",
    }

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if request.method in SAFE_METHODS:
            return True
        if user.is_superuser or user.is_staff:
            return True
        required_perm = self.PERM_MAP.get(request.method)
        return bool(required_perm and user.has_perm(required_perm))


class DocumentPermission(BasePermission):
    """
    Leitura pública (filtrada no queryset); escrita controlada pelas
    permissões RBAC do modelo Document.
    """

    PERM_MAP = {
        "POST": "inventory.add_document",
        "PUT": "inventory.change_document",
        "PATCH": "inventory.change_document",
        "DELETE": "inventory.delete_document",
    }

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.is_superuser:
            return True
        required_perm = self.PERM_MAP.get(request.method)
        return bool(required_perm and user.has_perm(required_perm))
